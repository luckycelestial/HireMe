import { body, param, query } from 'express-validator';

const APPLICATION_STATUSES = [
  'pending', 'reviewed', 'shortlisted', 'interviewed',
  'offered', 'hired', 'rejected', 'withdrawn',
];
const JOB_TYPES = ['full-time', 'part-time', 'remote', 'contract', 'internship', 'hybrid'];
const SORT_OPTIONS = ['newest', 'oldest', 'name-asc', 'name-desc'];

export const updateUserStatusValidator = [
  body('isActive')
    .notEmpty().withMessage('Status is required')
    .isBoolean().withMessage('Status must be a boolean'),
];

export const updateUserRoleValidator = [
  body('role')
    .notEmpty().withMessage('Role is required')
    .isIn(['candidate', 'company', 'admin']).withMessage("Role must be one of: 'candidate', 'company', 'admin'"),
];

export const updateAdAccessValidator = [
  body('canPostJobs')
    .notEmpty().withMessage('canPostJobs is required')
    .isBoolean().withMessage('canPostJobs must be a boolean'),
  body('durationDays')
    .optional({ nullable: true })
    .isInt({ min: 1, max: 3650 }).withMessage('durationDays must be between 1 and 3650'),
];

export const adminQueryValidator = [
  query('search')
    .optional()
    .trim()
    .isLength({ max: 100 }).withMessage('Search query cannot exceed 100 characters'),
  query('role')
    .optional()
    .isIn(['candidate', 'company', 'admin']).withMessage("Role must be one of: 'candidate', 'company', 'admin'"),
  query('isActive')
    .optional()
    .custom((value) => {
      if (value !== 'true' && value !== 'false') {
        throw new Error('isActive must be true or false');
      }
      return true;
    }),
  query('status')
    .optional()
    .isIn(APPLICATION_STATUSES).withMessage(`Status must be one of: ${APPLICATION_STATUSES.join(', ')}`),
  query('type')
    .optional()
    .isIn(JOB_TYPES).withMessage(`Type must be one of: ${JOB_TYPES.join(', ')}`),
  query('isFeatured')
    .optional()
    .custom((value) => {
      if (value !== 'true' && value !== 'false') {
        throw new Error('isFeatured must be true or false');
      }
      return true;
    }),
  query('page')
    .optional()
    .isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 50 }).withMessage('Limit must be between 1 and 50'),
  query('sort')
    .optional()
    .isIn(SORT_OPTIONS).withMessage(`Sort must be one of: ${SORT_OPTIONS.join(', ')}`),
  query('jobId')
    .optional()
    .isMongoId().withMessage('jobId must be a valid Mongo ID'),
  query('candidateId')
    .optional()
    .isMongoId().withMessage('candidateId must be a valid Mongo ID'),
];

export const verificationQueryValidator = [
  query('status')
    .optional()
    .isIn(['unverified', 'pending', 'verified', 'rejected', 'all'])
    .withMessage('Invalid verification status filter'),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 50 }),
];

export const reviewVerificationValidator = [
  param('companyId').isMongoId().withMessage('Invalid company ID'),
  body('status')
    .notEmpty().withMessage('Status is required')
    .isIn(['verified', 'rejected']).withMessage("Status must be 'verified' or 'rejected'"),
  body('rejectionReason')
    .optional({ values: 'falsy' })
    .isString().trim().isLength({ max: 500 }).escape(),
];

export const reviewJobApprovalValidator = [
  param('id').isMongoId().withMessage('Invalid job ID'),
  body('approvalStatus')
    .notEmpty().withMessage('approvalStatus is required')
    .isIn(['approved', 'rejected']).withMessage("approvalStatus must be 'approved' or 'rejected'"),
  body('rejectionReason')
    .optional({ values: 'falsy' })
    .isString().trim().isLength({ max: 500 }).escape(),
];

export const reportQueryValidator = [
  query('status')
    .optional()
    .isIn(['open', 'reviewing', 'resolved', 'dismissed', 'all'])
    .withMessage('Invalid report status filter'),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 50 }),
];

export const resolveReportValidator = [
  param('id').isMongoId().withMessage('Invalid report ID'),
  body('status')
    .notEmpty().withMessage('Status is required')
    .isIn(['reviewing', 'resolved', 'dismissed'])
    .withMessage("Status must be 'reviewing', 'resolved', or 'dismissed'"),
  body('adminNote')
    .optional({ values: 'falsy' })
    .isString().trim().isLength({ max: 1000 }).escape(),
  body('deactivateJob').optional().isBoolean(),
];

export const mongoIdParamValidator = [
  param('id').isMongoId().withMessage('Invalid ID'),
];
