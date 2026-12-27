export class StorageConfigError extends Error {
  constructor(message) {
    super(message);
    this.name = 'StorageConfigError';
    this.statusCode = 500;
  }
}

/**
 * Returns true when Google Drive storage is configured in environment variables.
 * When false, the upload controller gracefully falls back to legacy Cloudinary.
 */
export function isGoogleDriveConfigured() {
  const rootId = (
    process.env.GOOGLE_DRIVE_ROOT_FOLDER_ID ||
    process.env.GOOGLE_DRIVE_SHARED_DRIVE_ID ||
    ''
  ).trim();
  if (!rootId) return false;

  const authMode = (process.env.GOOGLE_DRIVE_AUTH_MODE || 'service_account').trim().toLowerCase();
  if (authMode === 'service_account') {
    return Boolean(
      process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL?.trim() &&
      process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY?.trim()
    );
  }
  if (authMode === 'oauth') {
    return Boolean(
      process.env.GOOGLE_CLIENT_ID?.trim() &&
      process.env.GOOGLE_CLIENT_SECRET?.trim() &&
      process.env.GOOGLE_REFRESH_TOKEN?.trim()
    );
  }
  return false;
}

/**
 * Loads and validates Google Drive configuration from server environment variables.
 * Never exposes credentials to the client.
 */
export function getGoogleDriveConfig() {
  const authModeRaw = (process.env.GOOGLE_DRIVE_AUTH_MODE || 'service_account').trim().toLowerCase();
  if (authModeRaw !== 'service_account' && authModeRaw !== 'oauth') {
    throw new StorageConfigError(
      `Invalid GOOGLE_DRIVE_AUTH_MODE '${authModeRaw}'. Expected 'service_account' or 'oauth'.`
    );
  }

  const sharedDriveId = process.env.GOOGLE_DRIVE_SHARED_DRIVE_ID?.trim() || undefined;
  const rootFolderId = (process.env.GOOGLE_DRIVE_ROOT_FOLDER_ID || sharedDriveId || '').trim();

  if (!rootFolderId) {
    throw new StorageConfigError(
      'GOOGLE_DRIVE_ROOT_FOLDER_ID (or GOOGLE_DRIVE_SHARED_DRIVE_ID) is required for Google Drive storage.'
    );
  }

  const deleteModeRaw = (process.env.GOOGLE_DRIVE_DELETE_MODE || 'trash').trim().toLowerCase();
  const deleteMode = deleteModeRaw === 'delete' ? 'delete' : 'trash';

  if (authModeRaw === 'service_account') {
    const email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL?.trim();
    const rawKey = process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY?.trim();

    if (!email || !rawKey) {
      throw new StorageConfigError(
        'Missing Google Drive service account credentials (GOOGLE_SERVICE_ACCOUNT_EMAIL, GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY).'
      );
    }

    return {
      authMode: 'service_account',
      rootFolderId,
      sharedDriveId,
      serviceAccountEmail: email,
      serviceAccountPrivateKey: rawKey.replace(/\\n/g, '\n'),
      deleteMode,
    };
  }

  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  const refreshToken = process.env.GOOGLE_REFRESH_TOKEN?.trim();

  if (!clientId || !clientSecret || !refreshToken) {
    throw new StorageConfigError(
      'Missing Google Drive OAuth credentials (GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REFRESH_TOKEN).'
    );
  }

  return {
    authMode: 'oauth',
    rootFolderId,
    sharedDriveId,
    oauthClientId: clientId,
    oauthClientSecret: clientSecret,
    oauthRefreshToken: refreshToken,
    deleteMode,
  };
}
