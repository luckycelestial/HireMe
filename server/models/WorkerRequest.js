import mongoose from 'mongoose';

const workerRequestSchema = new mongoose.Schema(
  {
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    requestType: {
      type: String,
      enum: ['north-indian-hindi'],
      default: 'north-indian-hindi',
    },
    jobTitle: {
      type: String,
      required: [true, 'Job role / title is required'],
      trim: true,
      maxlength: [120, 'Job role cannot exceed 120 characters'],
    },
    workerCount: {
      type: Number,
      required: [true, 'Number of workers is required'],
      min: [1, 'At least 1 worker is required'],
      max: [5000, 'Worker count cannot exceed 5000'],
    },
    district: {
      type: String,
      required: [true, 'District is required'],
      trim: true,
      maxlength: [80, 'District cannot exceed 80 characters'],
    },
    city: {
      type: String,
      trim: true,
      maxlength: [80, 'City cannot exceed 80 characters'],
    },
    salaryOffered: {
      type: String,
      trim: true,
      maxlength: [120, 'Salary details cannot exceed 120 characters'],
    },
    accommodationProvided: {
      type: Boolean,
      default: true,
    },
    foodProvided: {
      type: Boolean,
      default: false,
    },
    contactPhone: {
      type: String,
      trim: true,
      maxlength: [30, 'Contact phone cannot exceed 30 characters'],
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [1000, 'Notes cannot exceed 1000 characters'],
    },
    status: {
      type: String,
      enum: ['pending', 'contacted', 'fulfilled', 'closed'],
      default: 'pending',
      index: true,
    },
    adminNote: {
      type: String,
      trim: true,
      maxlength: [500, 'Admin note cannot exceed 500 characters'],
    },
    handledBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    handledAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

workerRequestSchema.index({ createdAt: -1 });
workerRequestSchema.index({ status: 1, createdAt: -1 });

const WorkerRequest = mongoose.model('WorkerRequest', workerRequestSchema);

export default WorkerRequest;
