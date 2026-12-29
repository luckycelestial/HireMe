import mongoose from 'mongoose';

const whatsappOtpSessionSchema = new mongoose.Schema(
  {
    sessionId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    codeHash: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    phone: {
      type: String,
      trim: true,
      default: null,
    },
    role: {
      type: String,
      enum: ['candidate', 'company'],
      default: 'candidate',
    },
    preferredLanguage: {
      type: String,
      enum: ['en', 'ta'],
      default: 'ta',
    },
    status: {
      type: String,
      enum: ['pending', 'verified', 'consumed', 'expired'],
      default: 'pending',
    },
    expiresAt: {
      type: Date,
      required: true,
    },
    verifiedAt: {
      type: Date,
      default: null,
    },
    consumedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Automatically remove expired verification sessions
whatsappOtpSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const WhatsappOtpSession = mongoose.model('WhatsappOtpSession', whatsappOtpSessionSchema);

export default WhatsappOtpSession;
