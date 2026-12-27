import { Readable } from 'node:stream';
import { getDriveAccessToken, getDriveClient, withDriveRetry } from './google-drive.client.js';
import { resolveTargetFolder, sanitizeFolderName } from './folder-manager.js';
import { getGoogleDriveConfig } from './storage.config.js';

/**
 * Uploads a validated file buffer into the user's private Google Drive folder.
 * Never assigns public sharing permissions.
 */
export async function uploadFileToDrive({
  userId,
  userRole,
  category,
  originalFilename,
  mimeType,
  buffer,
  driveOverride,
  configOverride,
}) {
  const config = configOverride ?? getGoogleDriveConfig();
  const drive = getDriveClient(driveOverride);
  const { ownerFolderId } = await resolveTargetFolder({
    userId,
    userRole,
    category,
    driveOverride: drive,
    configOverride: config,
  });

  const safeFilename = sanitizeFolderName(originalFilename, 'document');
  const bodyStream = Readable.from(buffer);

  const created = await withDriveRetry(() =>
    drive.files.create({
      requestBody: {
        name: safeFilename,
        parents: [ownerFolderId],
      },
      media: {
        mimeType,
        body: bodyStream,
      },
      fields: 'id, name, mimeType, size, parents, md5Checksum',
      supportsAllDrives: true,
    })
  );

  const driveFileId = String(created.data?.id || '');
  if (!driveFileId) {
    throw new Error('Google Drive upload succeeded without returning a file ID.');
  }

  return {
    driveFileId,
    parentFolderId: ownerFolderId,
    originalFilename: String(created.data?.name || safeFilename),
    mimeType: String(created.data?.mimeType || mimeType),
    fileSize: Number(created.data?.size || buffer.length),
    category,
  };
}

/**
 * Retrieves Drive file metadata for ownership, size, and MIME validation.
 */
export async function getDriveFileMetadata(driveFileId, driveOverride, configOverride) {
  const drive = getDriveClient(driveOverride);
  if (!driveOverride && configOverride) {
    getGoogleDriveConfig();
  }
  const res = await withDriveRetry(() =>
    drive.files.get({
      fileId: driveFileId,
      fields: 'id, name, mimeType, size, parents, createdTime, modifiedTime, md5Checksum, trashed',
      supportsAllDrives: true,
    })
  );

  const d = res.data || {};
  return {
    id: String(d.id || driveFileId),
    name: String(d.name || 'document'),
    mimeType: String(d.mimeType || 'application/octet-stream'),
    size: Number(d.size || 0),
    parents: Array.isArray(d.parents) ? d.parents.map(String) : [],
    createdTime: typeof d.createdTime === 'string' ? d.createdTime : undefined,
    modifiedTime: typeof d.modifiedTime === 'string' ? d.modifiedTime : undefined,
    md5Checksum: typeof d.md5Checksum === 'string' ? d.md5Checksum : undefined,
    trashed: Boolean(d.trashed),
  };
}

/**
 * Streams a private file from Google Drive for authorized backend download.
 */
export async function downloadFileFromDrive(driveFileId, driveOverride) {
  const drive = getDriveClient(driveOverride);
  const metadata = await getDriveFileMetadata(driveFileId, drive);

  if (metadata.trashed) {
    const err = new Error('Requested file has been deleted.');
    err.statusCode = 404;
    throw err;
  }

  const streamRes = await withDriveRetry(() =>
    drive.files.get(
      {
        fileId: driveFileId,
        alt: 'media',
        supportsAllDrives: true,
      },
      { responseType: 'stream' }
    )
  );

  return {
    stream: streamRes.data,
    metadata,
  };
}

/**
 * Soft-deletes (trashes) or permanently deletes a file in Google Drive.
 */
export async function deleteFileFromDrive(
  driveFileId,
  modeOverride,
  driveOverride,
  configOverride
) {
  const config = configOverride ?? getGoogleDriveConfig();
  const mode = modeOverride ?? config.deleteMode;
  const drive = getDriveClient(driveOverride);

  if (mode === 'delete') {
    await withDriveRetry(() =>
      drive.files.delete({
        fileId: driveFileId,
        supportsAllDrives: true,
      })
    );
  } else {
    await withDriveRetry(() =>
      drive.files.update({
        fileId: driveFileId,
        requestBody: { trashed: true },
        supportsAllDrives: true,
      })
    );
  }

  return true;
}

/**
 * Replaces an existing file safely: uploads the new file first, and only deletes
 * the old Drive file after the replacement succeeds.
 */
export async function replaceFileInDrive({
  oldDriveFileId,
  userId,
  userRole,
  category,
  originalFilename,
  mimeType,
  buffer,
  driveOverride,
  configOverride,
}) {
  const uploaded = await uploadFileToDrive({
    userId,
    userRole,
    category,
    originalFilename,
    mimeType,
    buffer,
    driveOverride,
    configOverride,
  });

  if (oldDriveFileId && oldDriveFileId !== uploaded.driveFileId) {
    await deleteFileFromDrive(oldDriveFileId, undefined, driveOverride, configOverride).catch(
      (err) => {
        console.warn('[GoogleDrive] Non-fatal cleanup failure for old file:', oldDriveFileId, err);
      }
    );
  }

  return uploaded;
}

/**
 * Initiates a Google Drive resumable upload session server-side without exposing tokens.
 */
export async function createResumableUploadSession({
  userId,
  userRole,
  category,
  originalFilename,
  mimeType,
  fileSize,
  origin,
  driveOverride,
  configOverride,
  accessTokenOverride,
  fetchImpl = fetch,
}) {
  const config = configOverride ?? getGoogleDriveConfig();
  const drive = getDriveClient(driveOverride);
  const { ownerFolderId } = await resolveTargetFolder({
    userId,
    userRole,
    category,
    driveOverride: drive,
    configOverride: config,
  });

  const safeFilename = sanitizeFolderName(originalFilename, 'document');
  const accessToken = accessTokenOverride ?? (await getDriveAccessToken(config));

  const headers = {
    Authorization: `Bearer ${accessToken}`,
    'Content-Type': 'application/json; charset=UTF-8',
    'X-Upload-Content-Type': mimeType,
    'X-Upload-Content-Length': String(fileSize),
  };
  if (origin) headers.Origin = origin;

  const res = await fetchImpl(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&supportsAllDrives=true',
    {
      method: 'POST',
      headers,
      body: JSON.stringify({
        name: safeFilename,
        parents: [ownerFolderId],
      }),
    }
  );

  if (!res.ok) {
    throw new Error(`Failed to initiate resumable upload session (${res.status}).`);
  }

  const uploadUrl = res.headers.get('location');
  if (!uploadUrl) {
    throw new Error('Google Drive did not return a resumable upload session URL.');
  }

  return { uploadUrl, ownerFolderId, safeFilename };
}
