import mongoose from 'mongoose';

const locationSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      unique: true,
    },
    nameTa: {
      type: String,
      required: true,
      trim: true,
    },
    state: {
      type: String,
      default: 'Tamil Nadu',
      index: true,
    },
    cities: {
      type: [String],
      default: [],
      index: true,
    },
    coordinates: {
      type: {
        type: String,
        enum: ['Point'],
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
      },
    },
    order: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

locationSchema.index({ coordinates: '2dsphere' });

const Location = mongoose.model('Location', locationSchema);
export default Location;
