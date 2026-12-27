import mongoose from 'mongoose';

const driveFolderCacheSchema = new mongoose.Schema(
  {
    cacheKey: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    folderName: {
      type: String,
      required: true,
      trim: true,
    },
    parentFolderId: {
      type: String,
      required: true,
      trim: true,
    },
    driveFolderId: {
      type: String,
      required: true,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

const DriveFolderCache = mongoose.model('DriveFolderCache', driveFolderCacheSchema);

export default DriveFolderCache;
