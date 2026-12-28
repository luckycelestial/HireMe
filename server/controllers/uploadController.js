import { Readable } from 'stream';
import mongoose from 'mongoose';
import cloudinary, { deleteFromCloudinary, generateSignedUrl } from '../utils/cloudinary.js';
import { validateFileContent } from '../utils/fileValidator.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';
import escapeRegex from '../utils/escapeRegex.js';
import Application from '../models/Application.js';
import FileAsset from '../models/FileAsset.js';
import { isGoogleDriveConfigured } from '../services/storage/storage.config.js';
import {
  uploadFileToDrive,
  downloadFileFromDrive,
  deleteFileFromDrive,
  replaceFileInDrive,
} from '../services/storage/google-drive.storage.js';
import { GoogleDriveQuotaError } from '../services/storage/google-drive.client.js';

const isPlaceholder = (val) =>
  !val ||
  /^your[_-]/i.test(val.trim()) ||
  val.toLowerCase().includes('placeholder') ||
  val.toLowerCase().includes('example');

const isCloudinaryConfigured = () =>
  !isPlaceholder(process.env.CLOUDINARY_CLOUD_NAME) &&
  !isPlaceholder(process.env.CLOUDINARY_API_KEY) &&
  !isPlaceholder(process.env.CLOUDINARY_API_SECRET);

/**
 * Uploads a buffer to Cloudinary via stream (legacy fallback when Drive is not configured).
 */
const uploadToCloudinary = (buffer, options) => {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(options, (error, result) => {
      if (error) reject(error);
      else resolve(result);
    });
    Readable.from(buffer).pipe(uploadStream);
  });
};

const extractFileAssetId = (value) => {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (mongoose.isValidObjectId(trimmed)) return trimmed;
  const match = trimmed.match(/\/api(?:\/v1)?\/upload\/files\/([a-f0-9]{24})/i);
  return match ? match[1] : null;
};

const canAccessPrivateAsset = async (asset, user) => {
  if (!user) return { allowed: false, status: 401, message: 'Authentication required.' };
  if (user.role === 'admin') return { allowed: true };

  const userId = user._id.toString();
  if (asset.uploadedBy.toString() === userId) return { allowed: true };

  if (user.role === 'company' && asset.category === 'resume') {
    const hasActiveApplication = await Application.exists({
      company: user._id,
      candidate: asset.uploadedBy,
      status: { $nin: ['withdrawn', 'rejected'] },
      cvUrl: { $regex: escapeRegex(asset._id.toString()) },
    });
    if (hasActiveApplication) return { allowed: true };
  }

  return { allowed: false, status: 403, message: 'You do not have permission to access this file.' };
};

/**
 * POST /api/upload/cv
 * Uploads a PDF CV/Resume (max 5MB).
 * Uses Google Drive when configured; otherwise falls back to Cloudinary.
 */
export const uploadCVFile = async (req, res) => {
  try {
    if (!req.file) {
      return sendError(res, 400, 'No CV file provided.');
    }

    let detectedMime;
    try {
      const validated = await validateFileContent(req.file.buffer, 'cv');
      detectedMime = validated.mime;
    } catch (validationErr) {
      return sendError(res, 400, validationErr.message || 'Invalid CV file.');
    }

    const userId = req.user._id.toString();
    const replaceAssetId = extractFileAssetId(req.body?.replaceFileId || req.body?.oldCvUrl);

    if (isGoogleDriveConfigured()) {
      let oldAsset = null;
      if (replaceAssetId) {
        oldAsset = await FileAsset.findOne({
          _id: replaceAssetId,
          uploadedBy: req.user._id,
          storageProvider: 'google_drive',
          isDeleted: false,
        });
      }

      const driveResult = oldAsset?.driveFileId
        ? await replaceFileInDrive({
            oldDriveFileId: oldAsset.driveFileId,
            userId,
            userRole: req.user.role,
            category: 'resume',
            originalFilename: req.file.originalname || `cv_${userId}.pdf`,
            mimeType: detectedMime || 'application/pdf',
            buffer: req.file.buffer,
          })
        : await uploadFileToDrive({
            userId,
            userRole: req.user.role,
            category: 'resume',
            originalFilename: req.file.originalname || `cv_${userId}.pdf`,
            mimeType: detectedMime || 'application/pdf',
            buffer: req.file.buffer,
          });

      const assetId = new mongoose.Types.ObjectId();
      const canonicalUrl = `/api/upload/files/${assetId}`;

      const asset = await FileAsset.create({
        _id: assetId,
        storageProvider: 'google_drive',
        driveFileId: driveResult.driveFileId,
        url: canonicalUrl,
        originalFilename: driveResult.originalFilename,
        mimeType: driveResult.mimeType,
        fileSize: driveResult.fileSize,
        category: 'resume',
        uploadedBy: req.user._id,
      });

      if (oldAsset) {
        oldAsset.isDeleted = true;
        oldAsset.deletedAt = new Date();
        await oldAsset.save().catch(() => {});
      }

      return sendSuccess(
        res,
        200,
        {
          url: canonicalUrl,
          publicId: asset._id.toString(),
          fileAssetId: asset._id.toString(),
          driveFileId: asset.driveFileId,
          storageProvider: 'google_drive',
          originalFilename: asset.originalFilename,
          mimeType: asset.mimeType,
          fileSize: asset.fileSize,
        },
        'CV uploaded successfully.'
      );
    }

    // Legacy Cloudinary upload
    const result = await uploadToCloudinary(req.file.buffer, {
      folder: 'jobboard/cvs',
      resource_type: 'raw',
      access_mode: 'authenticated',
      flags: 'attachment',
      public_id: `cv_${userId}_${Date.now()}`,
    });

    const asset = await FileAsset.create({
      storageProvider: 'cloudinary',
      cloudinaryPublicId: result.public_id,
      url: result.secure_url,
      originalFilename: req.file.originalname || 'resume.pdf',
      mimeType: detectedMime || 'application/pdf',
      fileSize: req.file.size,
      category: 'resume',
      uploadedBy: req.user._id,
    });

    return sendSuccess(
      res,
      200,
      {
        url: result.secure_url,
        publicId: result.public_id,
        fileAssetId: asset._id.toString(),
        storageProvider: 'cloudinary',
      },
      'CV uploaded successfully.'
    );
  } catch (error) {
    if (error instanceof GoogleDriveQuotaError) {
      return sendError(res, 507, error.message);
    }
    return sendError(res, 500, 'Failed to upload CV. Please try again.');
  }
};

/**
 * POST /api/upload/image
 * Uploads a profile avatar or company logo (JPEG, PNG, WebP — max 2MB).
 */
export const uploadImageFile = async (req, res) => {
  try {
    if (!req.file) {
      return sendError(res, 400, 'No image file provided.');
    }

    let detectedMime;
    try {
      const validated = await validateFileContent(req.file.buffer, 'image');
      detectedMime = validated.mime;
    } catch (validationErr) {
      return sendError(res, 400, validationErr.message || 'Invalid image file.');
    }

    const userId = req.user._id.toString();
    const category = req.user.role === 'company' ? 'company_logo' : 'avatar';
    const replaceAssetId = extractFileAssetId(req.body?.replaceFileId || req.body?.oldImageUrl);

    if (isGoogleDriveConfigured()) {
      let oldAsset = null;
      if (replaceAssetId) {
        oldAsset = await FileAsset.findOne({
          _id: replaceAssetId,
          uploadedBy: req.user._id,
          storageProvider: 'google_drive',
          isDeleted: false,
        });
      }

      const driveResult = oldAsset?.driveFileId
        ? await replaceFileInDrive({
            oldDriveFileId: oldAsset.driveFileId,
            userId,
            userRole: req.user.role,
            category,
            originalFilename: req.file.originalname || `${category}_${userId}.png`,
            mimeType: detectedMime || req.file.mimetype,
            buffer: req.file.buffer,
          })
        : await uploadFileToDrive({
            userId,
            userRole: req.user.role,
            category,
            originalFilename: req.file.originalname || `${category}_${userId}.png`,
            mimeType: detectedMime || req.file.mimetype,
            buffer: req.file.buffer,
          });

      const assetId = new mongoose.Types.ObjectId();
      const canonicalUrl = `/api/upload/files/${assetId}`;

      const asset = await FileAsset.create({
        _id: assetId,
        storageProvider: 'google_drive',
        driveFileId: driveResult.driveFileId,
        url: canonicalUrl,
        originalFilename: driveResult.originalFilename,
        mimeType: driveResult.mimeType,
        fileSize: driveResult.fileSize,
        category,
        uploadedBy: req.user._id,
      });

      if (oldAsset) {
        oldAsset.isDeleted = true;
        oldAsset.deletedAt = new Date();
        await oldAsset.save().catch(() => {});
      }

      return sendSuccess(
        res,
        200,
        {
          url: canonicalUrl,
          publicId: asset._id.toString(),
          fileAssetId: asset._id.toString(),
          driveFileId: asset.driveFileId,
          storageProvider: 'google_drive',
          originalFilename: asset.originalFilename,
          mimeType: asset.mimeType,
          fileSize: asset.fileSize,
        },
        'Image uploaded successfully.'
      );
    }

    if (isCloudinaryConfigured()) {
      // Legacy Cloudinary upload
      const result = await uploadToCloudinary(req.file.buffer, {
        folder: 'jobboard/images',
        resource_type: 'image',
        public_id: `img_${userId}_${Date.now()}`,
        transformation: [
          { width: 500, height: 500, crop: 'limit', quality: 'auto' },
          { flags: 'strip_profile' },
        ],
      });

      const asset = await FileAsset.create({
        storageProvider: 'cloudinary',
        cloudinaryPublicId: result.public_id,
        url: result.secure_url,
        originalFilename: req.file.originalname || 'image',
        mimeType: detectedMime || req.file.mimetype,
        fileSize: req.file.size,
        category,
        uploadedBy: req.user._id,
      });

      return sendSuccess(
        res,
        200,
        {
          url: result.secure_url,
          publicId: result.public_id,
          fileAssetId: asset._id.toString(),
          storageProvider: 'cloudinary',
        },
        'Image uploaded successfully.'
      );
    }

    // Built-in MongoDB FileAsset storage fallback when Drive & Cloudinary are not configured
    const assetId = new mongoose.Types.ObjectId();
    const canonicalUrl = `/api/upload/files/${assetId}`;

    const asset = await FileAsset.create({
      _id: assetId,
      storageProvider: 'inline_db',
      data: req.file.buffer,
      url: canonicalUrl,
      originalFilename: req.file.originalname || `${category}_${userId}.png`,
      mimeType: detectedMime || req.file.mimetype,
      fileSize: req.file.size,
      category,
      uploadedBy: req.user._id,
    });

    if (replaceAssetId) {
      await FileAsset.updateOne(
        {
          _id: replaceAssetId,
          uploadedBy: req.user._id,
          storageProvider: 'inline_db',
          isDeleted: false,
        },
        { $set: { isDeleted: true, deletedAt: new Date() }, $unset: { data: 1 } }
      ).catch(() => {});
    }

    return sendSuccess(
      res,
      200,
      {
        url: canonicalUrl,
        publicId: asset._id.toString(),
        fileAssetId: asset._id.toString(),
        storageProvider: 'inline_db',
        originalFilename: asset.originalFilename,
        mimeType: asset.mimeType,
        fileSize: asset.fileSize,
      },
      'Image uploaded successfully.'
    );
  } catch (error) {
    if (error instanceof GoogleDriveQuotaError) {
      return sendError(res, 507, error.message);
    }
    return sendError(res, 500, 'Failed to upload image. Please try again.');
  }
};

/**
 * GET /api/upload/files/:id
 * Streams a Google Drive file (or redirects legacy Cloudinary) after enforcing access control.
 * - Resumes & verification docs: STRICTLY authenticated + authorized (owner, active employer, admin).
 * - Avatars & company logos: public read to match existing UI visibility.
 */
export const streamFileById = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return sendError(res, 400, 'Invalid file ID.');
    }

    const asset = await FileAsset.findOne({ _id: id, isDeleted: false }).select('+data');
    if (!asset) {
      return sendError(res, 404, 'File not found.');
    }

    if (asset.category === 'resume' || asset.category === 'verification_doc') {
      const authCheck = await canAccessPrivateAsset(asset, req.user);
      if (!authCheck.allowed) {
        return sendError(res, authCheck.status, authCheck.message);
      }
    }

    if (asset.storageProvider === 'inline_db') {
      if (!asset.data) {
        return sendError(res, 404, 'File content not found.');
      }
      const safeName = String(asset.originalFilename || 'file').replace(/"/g, '');
      res.setHeader('Content-Type', asset.mimeType || 'application/octet-stream');
      res.setHeader('Content-Disposition', `inline; filename="${safeName}"`);
      res.setHeader('Cache-Control', 'public, max-age=86400');
      return res.send(asset.data);
    }

    if (asset.storageProvider === 'cloudinary') {
      const redirectUrl =
        asset.category === 'resume' && asset.cloudinaryPublicId
          ? generateSignedUrl(asset.cloudinaryPublicId, 'raw', 3600)
          : asset.url;
      return res.redirect(redirectUrl);
    }

    const { stream, metadata } = await downloadFileFromDrive(asset.driveFileId);
    const disposition = req.query.download === '1' ? 'attachment' : 'inline';
    const safeName = String(asset.originalFilename || metadata.name || 'file').replace(/"/g, '');

    res.setHeader('Content-Type', asset.mimeType || metadata.mimeType || 'application/octet-stream');
    res.setHeader('Content-Disposition', `${disposition}; filename="${safeName}"`);
    if (asset.category === 'resume' || asset.category === 'verification_doc') {
      res.setHeader('Cache-Control', 'private, no-store');
    } else {
      res.setHeader('Cache-Control', 'public, max-age=3600');
    }

    stream.on('error', () => {
      if (!res.headersSent) {
        sendError(res, 500, 'Failed to stream file.');
      }
    });
    stream.pipe(res);
  } catch (error) {
    const status = error.statusCode || 500;
    return sendError(res, status, status === 404 ? error.message : 'Failed to retrieve file.');
  }
};

/**
 * GET /api/upload/cv/signed-url
 * Supports both Drive FileAsset IDs/URLs and legacy Cloudinary public IDs.
 */
export const getSignedCvUrl = async (req, res) => {
  try {
    const rawId = req.query.fileId || req.query.publicId;

    if (typeof rawId !== 'string' || !rawId.trim()) {
      return sendError(res, 400, 'Public ID is required.');
    }

    // 1. Check if this refers to a Google Drive / FileAsset record
    const assetId = extractFileAssetId(rawId);
    if (assetId) {
      const asset = await FileAsset.findOne({ _id: assetId, isDeleted: false });
      if (!asset) {
        return sendError(res, 404, 'CV file not found.');
      }
      const authCheck = await canAccessPrivateAsset(asset, req.user);
      if (!authCheck.allowed) {
        return sendError(res, authCheck.status, authCheck.message);
      }

      if (asset.storageProvider === 'google_drive') {
        return sendSuccess(
          res,
          200,
          { signedUrl: `/api/upload/files/${asset._id}`, storageProvider: 'google_drive' },
          'Authorized file URL generated.'
        );
      }

      const signedUrl = generateSignedUrl(asset.cloudinaryPublicId, 'raw', 3600);
      return sendSuccess(res, 200, { signedUrl, storageProvider: 'cloudinary' }, 'Signed URL generated.');
    }

    // 2. Legacy Cloudinary publicId flow
    const publicIdFilename = rawId.split('/').pop();
    const ownerIdMatch = publicIdFilename?.match(/^cv_([a-f0-9]{24})_/);
    const cvOwnerId = ownerIdMatch?.[1];

    if (!cvOwnerId) {
      return sendError(res, 400, 'Invalid CV public ID format.');
    }

    const userId = req.user._id.toString();
    const userRole = req.user.role;

    if (userRole === 'admin') {
      const signedUrl = generateSignedUrl(rawId, 'raw', 3600);
      return sendSuccess(res, 200, { signedUrl, storageProvider: 'cloudinary' }, 'Signed URL generated.');
    }

    if (userRole === 'candidate') {
      if (cvOwnerId !== userId) {
        return sendError(res, 403, 'You can only access your own CV.');
      }
      const signedUrl = generateSignedUrl(rawId, 'raw', 3600);
      return sendSuccess(res, 200, { signedUrl, storageProvider: 'cloudinary' }, 'Signed URL generated.');
    }

    if (userRole === 'company') {
      const hasActiveApplication = await Application.exists({
        company: req.user._id,
        candidate: cvOwnerId,
        status: { $nin: ['withdrawn', 'rejected'] },
        cvUrl: { $regex: escapeRegex(publicIdFilename) },
      });

      if (!hasActiveApplication) {
        return sendError(res, 403, 'You can only access CVs from candidates who applied to your jobs.');
      }

      const signedUrl = generateSignedUrl(rawId, 'raw', 3600);
      return sendSuccess(res, 200, { signedUrl, storageProvider: 'cloudinary' }, 'Signed URL generated.');
    }

    return sendError(res, 403, 'Access denied.');
  } catch {
    return sendError(res, 500, 'Failed to generate signed URL.');
  }
};

/**
 * DELETE /api/upload
 * Soft-deletes Google Drive files (Trash) or deletes legacy Cloudinary files.
 */
export const deleteFile = async (req, res) => {
  try {
    const { fileAssetId, publicId, resourceType } = req.body;
    const assetId = extractFileAssetId(fileAssetId || publicId);

    if (assetId) {
      const asset = await FileAsset.findOne({ _id: assetId, isDeleted: false });
      if (!asset) {
        return sendError(res, 404, 'File not found.');
      }
      if (asset.uploadedBy.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
        return sendError(res, 403, 'You can only delete your own files.');
      }

      if (asset.storageProvider === 'google_drive' && asset.driveFileId) {
        await deleteFileFromDrive(asset.driveFileId);
      } else if (asset.cloudinaryPublicId) {
        await deleteFromCloudinary(asset.cloudinaryPublicId, asset.category === 'resume' ? 'raw' : 'image');
      }

      asset.isDeleted = true;
      asset.deletedAt = new Date();
      if (asset.storageProvider === 'inline_db') {
        asset.data = undefined;
      }
      await asset.save();

      return sendSuccess(res, 200, null, 'File deleted successfully.');
    }

    if (typeof publicId !== 'string' || !publicId.trim() || typeof resourceType !== 'string') {
      return sendError(res, 400, 'Public ID and resource type are required.');
    }

    const allowedResourceTypes = ['image', 'raw'];
    if (!allowedResourceTypes.includes(resourceType)) {
      return sendError(res, 400, 'Invalid resource type. Allowed: image, raw.');
    }

    const userId = req.user._id.toString();
    const publicIdFilename = publicId.split('/').pop();
    const ownerIdMatch = publicIdFilename?.match(/^(?:cv|img)_([a-f0-9]{24})_/);
    const fileOwnerId = ownerIdMatch?.[1];

    if (fileOwnerId !== userId && req.user.role !== 'admin') {
      return sendError(res, 403, 'You can only delete your own files.');
    }

    await deleteFromCloudinary(publicId, resourceType);

    return sendSuccess(res, 200, null, 'File deleted successfully.');
  } catch {
    return sendError(res, 500, 'Failed to delete file.');
  }
};
