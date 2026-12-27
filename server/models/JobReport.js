import mongoose from 'mongoose';

const jobReportSchema = new mongoose.Schema(
  {
    job: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Job',
      required: [true, 'Job reference is required'],
    },
    reportedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Reporter reference is required'],
    },
    reason: {
      type: String,
      required: [true, 'Report reason is required'],
      enum: {
        values: ['fake-job', 'scam-fee', 'wrong-salary', 'expired', 'inappropriate', 'other'],
        message: '{VALUE} is not a valid report reason',
      },
    },
    description: {
      type: String,
      trim: true,
      maxlength: [1000, 'Description cannot exceed 1000 characters'],
    },
    status: {
      type: String,
      enum: ['open', 'reviewing', 'resolved', 'dismissed'],
      default: 'open',
    },
    adminNote: {
      type: String,
      trim: true,
      maxlength: [1000, 'Admin note cannot exceed 1000 characters'],
    },
    resolvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    resolvedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

jobReportSchema.index({ job: 1, reportedBy: 1 }, { unique: true });
jobReportSchema.index({ status: 1, createdAt: -1 });

const JobReport = mongoose.model('JobReport', jobReportSchema);

export default JobReport;
