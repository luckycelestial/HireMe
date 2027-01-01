import { Router } from 'express';
import {
  createJob,
  getAllJobs,
  getJobBySlug,
  getJobStats,
  getJobTeasers,
  getMyJobs,
  exportMyJobsExcel,
  exportJobExcel,
  updateJob,
  deleteJob,
  toggleJobStatus,
  getSimilarJobs,
  reportJob,
} from '../controllers/jobController.js';
import { protect, requireRole } from '../middlewares/auth.js';
import { searchLimiter } from '../middlewares/rateLimiter.js';
import validate from '../middlewares/validate.js';
import {
  createJobValidator,
  updateJobValidator,
  jobQueryValidator,
  reportJobValidator,
} from '../validators/jobValidator.js';

const router = Router();

// Company-only routes
router.post('/', protect, requireRole('company'), createJobValidator, validate, createJob);
router.get('/my-jobs', protect, requireRole('company'), getMyJobs);
router.get('/my-jobs/export', protect, requireRole('company'), exportMyJobsExcel);

// Public preview & aggregate stats only (logged-out users cannot view full jobs or contact info)
router.get('/stats', getJobStats);
router.get('/teasers', getJobTeasers);

// Authenticated-only job discovery & details
router.get('/', protect, searchLimiter, jobQueryValidator, validate, getAllJobs);
router.get('/:slug', protect, getJobBySlug);
router.get('/:slug/similar', protect, getSimilarJobs);

// Protected company routes (by ID)
router.get('/:id/export', protect, requireRole('company', 'admin'), exportJobExcel);
router.put('/:id', protect, requireRole('company', 'admin'), updateJobValidator, validate, updateJob);
router.delete('/:id', protect, requireRole('company', 'admin'), deleteJob);
router.patch('/:id/toggle', protect, requireRole('company'), toggleJobStatus);
router.post('/:id/report', protect, reportJobValidator, validate, reportJob);

export default router;
