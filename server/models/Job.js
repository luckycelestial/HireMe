import mongoose from 'mongoose';
import { TN_CATEGORY_VALUES, TN_QUALIFICATION_VALUES } from '../utils/tnData.js';
import { TN_DISTRICT_COORDS, normalizeDistrictName } from '../utils/tnGeo.js';

const jobSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Job title is required'],
      trim: true,
      minlength: [3, 'Title must be at least 3 characters'],
      maxlength: [150, 'Title cannot exceed 150 characters'],
    },
    titleTa: {
      type: String,
      trim: true,
      maxlength: [200, 'Tamil title cannot exceed 200 characters'],
    },
    slug: {
      type: String,
    },
    description: {
      type: String,
      required: [true, 'Job description is required'],
      minlength: [50, 'Description must be at least 50 characters'],
      maxlength: [10000, 'Description cannot exceed 10000 characters'],
    },
    requirements: {
      type: String,
      maxlength: [5000, 'Requirements cannot exceed 5000 characters'],
    },
    responsibilities: {
      type: String,
      maxlength: [5000, 'Responsibilities cannot exceed 5000 characters'],
    },
    benefits: {
      type: String,
      maxlength: [3000, 'Benefits cannot exceed 3000 characters'],
    },
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Company reference is required'],
    },
    location: {
      type: String,
      required: [true, 'Location is required'],
      trim: true,
      maxlength: [100, 'Location cannot exceed 100 characters'],
    },
    type: {
      type: String,
      required: [true, 'Job type is required'],
      enum: {
        values: ['full-time', 'part-time', 'remote', 'contract', 'internship', 'hybrid'],
        message: '{VALUE} is not a valid job type',
      },
    },
    salary: {
      min: {
        type: Number,
        min: [0, 'Minimum salary cannot be negative'],
      },
      max: Number,
      currency: {
        type: String,
        default: 'INR',
      },
      period: {
        type: String,
        enum: {
          values: ['hourly', 'monthly', 'yearly'],
          message: '{VALUE} is not a valid salary period',
        },
        default: 'monthly',
      },
      note: {
        type: String,
        trim: true,
        maxlength: [140, 'Salary note cannot exceed 140 characters'],
      },
      negotiable: {
        type: Boolean,
        default: false,
      },
    },
    skills: {
      type: [String],
      default: [],
      validate: [
        {
          validator: (val) => val.length <= 15,
          message: 'Cannot have more than 15 skills',
        },
      ],
    },
    district: {
      type: String,
      trim: true,
      maxlength: [80, 'District cannot exceed 80 characters'],
    },
    city: {
      type: String,
      trim: true,
      maxlength: [80, 'City cannot exceed 80 characters'],
    },
    state: {
      type: String,
      trim: true,
      default: 'Tamil Nadu',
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
    category: {
      type: String,
      enum: {
        values: TN_CATEGORY_VALUES,
        message: '{VALUE} is not a valid job category',
      },
      default: 'other',
    },
    qualification: {
      type: String,
      enum: {
        values: TN_QUALIFICATION_VALUES,
        message: '{VALUE} is not a valid qualification',
      },
      default: 'any',
    },
    isFresherFriendly: {
      type: Boolean,
      default: false,
    },
    isUrgent: {
      type: Boolean,
      default: false,
    },
    shift: {
      type: String,
      enum: {
        values: ['day', 'night', 'rotational', 'flexible'],
        message: '{VALUE} is not a valid shift',
      },
      default: 'day',
    },
    genderPreference: {
      type: String,
      enum: {
        values: ['any', 'female', 'male'],
        message: '{VALUE} is not a valid gender preference',
      },
      default: 'any',
    },
    perks: {
      foodProvided: { type: Boolean, default: false },
      accommodationProvided: { type: Boolean, default: false },
      pfEsi: { type: Boolean, default: false },
      travelAllowance: { type: Boolean, default: false },
    },
    requireCv: {
      type: Boolean,
      default: false,
    },
    contactOptions: {
      allowPhone: { type: Boolean, default: false },
      phone: { type: String, trim: true, maxlength: 20 },
      allowWhatsapp: { type: Boolean, default: false },
      whatsapp: { type: String, trim: true, maxlength: 20 },
      allowEmail: { type: Boolean, default: false },
      email: { type: String, trim: true, maxlength: 120 },
      isWalkIn: { type: Boolean, default: false },
      walkInAddress: { type: String, trim: true, maxlength: 300 },
      walkInTiming: { type: String, trim: true, maxlength: 120 },
    },
    approvalStatus: {
      type: String,
      enum: {
        values: ['pending', 'approved', 'rejected'],
        message: '{VALUE} is not a valid approval status',
      },
      default: 'pending',
    },
    rejectionReason: {
      type: String,
      trim: true,
      maxlength: [500, 'Rejection reason cannot exceed 500 characters'],
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    reviewedAt: {
      type: Date,
    },
    reportCount: {
      type: Number,
      default: 0,
    },
    experience: {
      type: String,
      enum: {
        values: ['entry', 'junior', 'mid', 'senior', 'lead', 'manager', 'any'],
        message: '{VALUE} is not a valid experience level',
      },
      default: 'any',
    },
    education: {
      type: String,
      enum: {
        values: ['none', 'high-school', 'bachelor', 'master', 'any'],
        message: '{VALUE} is not a valid education level',
      },
      default: 'any',
    },
    department: {
      type: String,
      trim: true,
      maxlength: [100, 'Department cannot exceed 100 characters'],
    },
    positions: {
      type: Number,
      min: [1, 'At least 1 position is required'],
      default: 1,
    },
    deadline: {
      type: Date,
      validate: {
        validator: function (val) {
          if (!val) return true;
          return val > new Date();
        },
        message: 'Deadline must be a future date',
      },
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
    views: {
      type: Number,
      default: 0,
    },
    applicationCount: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Indexes
jobSchema.index({ slug: 1 }, { unique: true });
jobSchema.index({ company: 1, createdAt: -1 });
jobSchema.index({ type: 1 });
jobSchema.index({ location: 1 });
jobSchema.index({ isActive: 1, createdAt: -1 });
jobSchema.index({ skills: 1 });
jobSchema.index({ isFeatured: -1, createdAt: -1 });
jobSchema.index({ approvalStatus: 1, isActive: 1, district: 1, category: 1, createdAt: -1 });
jobSchema.index({ qualification: 1, isFresherFriendly: 1 });
jobSchema.index({ coordinates: '2dsphere' });
jobSchema.index({ title: 'text', description: 'text', skills: 'text' });

// Pre-save hook — generate slug from title & auto-populate district coordinates
jobSchema.pre('save', async function () {
  if (!this.coordinates?.coordinates?.length) {
    const dist = normalizeDistrictName(this.district || this.location);
    const coords = dist ? TN_DISTRICT_COORDS[dist] : null;
    if (coords) {
      this.coordinates = { type: 'Point', coordinates: [coords[1], coords[0]] };
    }
  }

  if (!this.isModified('title')) return;

  const baseSlug = this.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const suffix = Date.now().toString(36).slice(-5);
  this.slug = `${baseSlug}-${suffix}`;
});

const Job = mongoose.model('Job', jobSchema);

export default Job;
