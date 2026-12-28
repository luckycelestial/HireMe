import mongoose from 'mongoose';

const fileAssetSchema = new mongoose.Schema(
  {
    storageProvider: {
      type: String,
      enum: ['google_drive', 'cloudinary', 'inline_db'],
      required: true,
    },
    driveFileId: {
      type: String,
      trim: true,
    },
    cloudinaryPublicId: {
      type: String,
      trim: true,
    },
    data: {
      type: Buffer,
      select: false,
    },
    url: {
      type: String,
      trim: true,
    },
    originalFilename: {
      type: String,
      required: true,
      trim: true,
      maxlength: 255,
    },
    mimeType: {
      type: String,
      required: true,
      trim: true,
    },
    fileSize: {
      type: Number,
      required: true,
      min: 0,
    },
    category: {
      type: String,
      enum: ['resume', 'avatar', 'company_logo', 'verification_doc'],
      required: true,
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    isDeleted: {
      type: Boolean,
      default: false,
    },
    deletedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

fileAssetSchema.index({ uploadedBy: 1, category: 1, isDeleted: 1, createdAt: -1 });
fileAssetSchema.index({ driveFileId: 1 }, { sparse: true });
fileAssetSchema.index({ cloudinaryPublicId: 1 }, { sparse: true });

const FileAsset = mongoose.model('FileAsset', fileAssetSchema);

export default FileAsset;
