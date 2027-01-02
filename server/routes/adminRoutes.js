import { Router } from 'express';
import {
  getAdminDashboard,
  getAllUsers,
  getUserById,
  updateUserStatus,
  updateUserRole,
  updateCompanyAdAccess,
  deleteUser,
  getAllJobsAdmin,
  toggleJobFeatured,
  toggleJobActive,
  deleteJobAdmin,
  getAllApplicationsAdmin,
  getPlatformAnalytics,
  getCompanyVerifications,
  reviewCompanyVerification,
  reviewJobApproval,
  getJobReports,
  resolveJobReport,
  exportAllAdminDataExcel,
  updateWorkerRequestStatus,
} from '../controllers/adminController.js';
import { protect, requireRole } from '../middlewares/auth.js';
import { adminLimiter } from '../middlewares/rateLimiter.js';
import validate from '../middlewares/validate.js';
import {
  updateUserStatusValidator,
  updateUserRoleValidator,
  updateAdAccessValidator,
  adminQueryValidator,
  verificationQueryValidator,
  reviewVerificationValidator,
  reviewJobApprovalValidator,
  reportQueryValidator,
  resolveReportValidator,
  mongoIdParamValidator,
} from '../validators/adminValidator.js';

const router = Router();

// All admin routes: protect + requireRole('admin') + adminLimiter
router.use(protect, requireRole('admin'), adminLimiter);

// Dashboard & Analytics
router.get('/dashboard', getAdminDashboard);
router.get('/analytics', getPlatformAnalytics);
router.get('/export', exportAllAdminDataExcel);
router.patch('/worker-requests/:id', mongoIdParamValidator, validate, updateWorkerRequestStatus);

// User management
router.get('/users', adminQueryValidator, validate, getAllUsers);
router.get('/users/:id', mongoIdParamValidator, validate, getUserById);
router.patch('/users/:id/status', mongoIdParamValidator, updateUserStatusValidator, validate, updateUserStatus);
router.patch('/users/:id/role', mongoIdParamValidator, updateUserRoleValidator, validate, updateUserRole);
router.patch('/users/:id/ad-access', mongoIdParamValidator, updateAdAccessValidator, validate, updateCompanyAdAccess);
router.delete('/users/:id', mongoIdParamValidator, validate, deleteUser);

// Job management
router.get('/jobs', adminQueryValidator, validate, getAllJobsAdmin);
router.patch('/jobs/:id/featured', mongoIdParamValidator, validate, toggleJobFeatured);
router.patch('/jobs/:id/active', mongoIdParamValidator, validate, toggleJobActive);
router.patch('/jobs/:id/approval', reviewJobApprovalValidator, validate, reviewJobApproval);
router.delete('/jobs/:id', mongoIdParamValidator, validate, deleteJobAdmin);

// Employer verifications
router.get('/verifications', verificationQueryValidator, validate, getCompanyVerifications);
router.patch('/verifications/:companyId', reviewVerificationValidator, validate, reviewCompanyVerification);

// Job reports & moderation
router.get('/reports', reportQueryValidator, validate, getJobReports);
router.patch('/reports/:id', resolveReportValidator, validate, resolveJobReport);

// Application management
router.get('/applications', adminQueryValidator, validate, getAllApplicationsAdmin);

export default router;
