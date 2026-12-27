import { Router } from 'express';
import { protect, requireRole } from '../middlewares/auth.js';
import validate from '../middlewares/validate.js';
import { verificationValidator } from '../validators/userValidator.js';
import {
  getCompanyPublicProfile,
  getCandidateProfile,
  getCandidateDashboardStats,
  getCompanyDashboardStats,
  getCompanyAnalytics,
  submitCompanyVerification,
} from '../controllers/userController.js';

const router = Router();

// Dashboard & analytics routes MUST be defined BEFORE :id param routes
router.get(
  '/candidate/dashboard',
  protect,
  requireRole('candidate'),
  getCandidateDashboardStats
);

router.get(
  '/company/dashboard',
  protect,
  requireRole('company'),
  getCompanyDashboardStats
);

router.get(
  '/company/analytics',
  protect,
  requireRole('company'),
  getCompanyAnalytics
);

router.post(
  '/company/verification',
  protect,
  requireRole('company'),
  verificationValidator,
  validate,
  submitCompanyVerification
);

// Param-based routes
router.get('/company/:id', getCompanyPublicProfile);

router.get(
  '/candidate/:id',
  protect,
  requireRole('company', 'admin'),
  getCandidateProfile
);

export default router;
