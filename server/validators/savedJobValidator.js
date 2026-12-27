import { query } from 'express-validator';
import mongoose from 'mongoose';

export const checkSavedValidator = [
  query('jobIds')
    .notEmpty().withMessage('Job IDs are required')
    .custom((value) => {
      const rawIds = Array.isArray(value) ? value : String(value).split(',');
      const ids = rawIds.map((id) => id.trim()).filter(Boolean);
      if (ids.length === 0) {
        throw new Error('Job IDs are required');
      }
      const allValid = ids.every((id) => mongoose.Types.ObjectId.isValid(id));
      if (!allValid) {
        throw new Error('All job IDs must be valid Mongo IDs');
      }
      return true;
    }),
];
