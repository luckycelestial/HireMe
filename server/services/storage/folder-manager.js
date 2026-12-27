import mongoose from 'mongoose';
import DriveFolderCache from '../../models/DriveFolderCache.js';
import { buildDriveListParams, getDriveClient, withDriveRetry } from './google-drive.client.js';
import { getGoogleDriveConfig } from './storage.config.js';

const FOLDER_MIME = 'application/vnd.google-apps.folder';
const inMemoryFolderCache = new Map();

export function resetFolderCache() {
  inMemoryFolderCache.clear();
}

export function sanitizeFolderName(name, fallback = 'file') {
  const cleaned = String(name || '')
    .replace(/[\\/:*?"<>|]/g, '_')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 120);
  return cleaned || fallback;
}

function escapeDriveQueryValue(value) {
  return String(value).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

/**
 * Lazily finds or creates a folder under `parentFolderId` and caches its Drive folder ID
 * in memory and (when MongoDB is connected) in `DriveFolderCache`.
 */
async function getOrCreateFolder({ folderName, parentFolderId, drive, config }) {
  const safeName = sanitizeFolderName(folderName, 'folder');
  const cacheKey = `${parentFolderId}:${safeName}`;

  if (inMemoryFolderCache.has(cacheKey)) {
    return inMemoryFolderCache.get(cacheKey);
  }

  // Check MongoDB cache if connected
  if (mongoose.connection.readyState === 1) {
    try {
      const cached = await DriveFolderCache.findOne({ cacheKey }).lean();
      if (cached?.driveFolderId) {
        inMemoryFolderCache.set(cacheKey, cached.driveFolderId);
        return cached.driveFolderId;
      }
    } catch {
      // Non-fatal
    }
  }

  const query = `name = '${escapeDriveQueryValue(safeName)}' and mimeType = '${FOLDER_MIME}' and '${escapeDriveQueryValue(parentFolderId)}' in parents and trashed = false`;
  const listRes = await withDriveRetry(() =>
    drive.files.list(buildDriveListParams(query, config, 'files(id, name)'))
  );

  let folderId = listRes.data?.files?.[0]?.id ? String(listRes.data.files[0].id) : '';

  if (!folderId) {
    const createRes = await withDriveRetry(() =>
      drive.files.create({
        requestBody: {
          name: safeName,
          mimeType: FOLDER_MIME,
          parents: [parentFolderId],
        },
        fields: 'id, name',
        supportsAllDrives: true,
      })
    );
    folderId = String(createRes.data?.id || '');
    if (!folderId) {
      throw new Error(`Failed to create Google Drive folder '${safeName}'.`);
    }
  }

  inMemoryFolderCache.set(cacheKey, folderId);
  if (mongoose.connection.readyState === 1) {
    try {
      await DriveFolderCache.findOneAndUpdate(
        { cacheKey },
        { cacheKey, folderName: safeName, parentFolderId, driveFolderId: folderId },
        { upsert: true, returnDocument: 'after' }
      );
    } catch {
      // Non-fatal
    }
  }

  return folderId;
}

/**
 * Resolves the HireMe folder hierarchy:
 * HireMe/
 *   Resumes/candidate_<id>/
 *   ProfileImages/candidate_<id>/
 *   CompanyAssets/company_<id>/
 */
export async function resolveTargetFolder({
  userId,
  userRole,
  category,
  driveOverride,
  configOverride,
}) {
  const config = configOverride ?? getGoogleDriveConfig();
  const drive = getDriveClient(driveOverride);

  const appRootId = await getOrCreateFolder({
    folderName: 'HireMe',
    parentFolderId: config.rootFolderId,
    drive,
    config,
  });

  let categoryRootName = 'ProfileImages';
  let ownerFolderName = `candidate_${userId}`;

  if (category === 'resume') {
    categoryRootName = 'Resumes';
    ownerFolderName = `candidate_${userId}`;
  } else if (category === 'company_logo' || category === 'verification_doc' || userRole === 'company') {
    categoryRootName = 'CompanyAssets';
    ownerFolderName = `company_${userId}`;
  } else {
    categoryRootName = 'ProfileImages';
    ownerFolderName = `candidate_${userId}`;
  }

  const categoryFolderId = await getOrCreateFolder({
    folderName: categoryRootName,
    parentFolderId: appRootId,
    drive,
    config,
  });

  const ownerFolderId = await getOrCreateFolder({
    folderName: ownerFolderName,
    parentFolderId: categoryFolderId,
    drive,
    config,
  });

  return { appRootId, categoryFolderId, ownerFolderId };
}
