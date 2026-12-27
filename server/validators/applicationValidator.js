import { body, query } from 'express-validator';

const APPLICATION_STATUSES = [
  'pending', 'reviewed', 'shortlisted', 'interviewed',
  'offered', 'hired', 'rejected', 'withdrawn',
];
const CURRENCIES = ['INR', 'USD', 'EUR', 'GBP', 'TRY'];

export const applicationQueryValidator = [
  query('status')
    .optional()
    .isIn(APPLICATION_STATUSES).withMessage(`Status must be one of: ${APPLICATION_STATUSES.join(', ')}`),
  query('rating')
    .optional()
    .isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5'),
  query('page')
    .optional()
    .isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 50 }).withMessage('Limit must be between 1 and 50'),
  query('search')
    .optional()
    .isString().withMessage('Search must be a string')
    .trim()
    .isLength({ max: 100 }).withMessage('Search query cannot exceed 100 characters'),
  query('sort')
    .optional()
    .isIn(['createdAt', '-createdAt', '-rating']).withMessage('Invalid sort option'),
];

export const applyValidator = [
  body('cvUrl')
    .optional({ values: 'falsy' })
    .isURL().withMessage('Invalid CV URL'),
  body('coverLetter')
    .optional()
    .trim()
    .isLength({ max: 5000 }).withMessage('Cover letter cannot exceed 5000 characters')
    .escape(),
  body('expectedSalary.min')
    .optional()
    .isFloat({ min: 0 }).withMessage('Expected minimum salary must be a positive number'),
  body('expectedSalary.max')
    .optional()
    .isFloat({ min: 0 }).withMessage('Expected maximum salary must be a positive number'),
  body('expectedSalary.currency')
    .optional()
    .isIn(CURRENCIES).withMessage(`Currency must be one of: ${CURRENCIES.join(', ')}`),
  body('availableFrom')
    .optional()
    .isISO8601().withMessage('Available from must be a valid date'),
];

export const updateStatusValidator = [
  body('status')
    .notEmpty().withMessage('Status is required')
    .isIn(APPLICATION_STATUSES).withMessage(`Status must be one of: ${APPLICATION_STATUSES.join(', ')}`),
  body('statusNote')
    .optional()
    .trim()
    .isLength({ max: 1000 }).withMessage('Status note cannot exceed 1000 characters')
    .escape(),
];

export const updateNotesValidator = [
  body('internalNotes')
    .optional()
    .trim()
    .isLength({ max: 2000 }).withMessage('Internal notes cannot exceed 2000 characters')
    .escape(),
  body('rating')
    .optional()
    .isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5'),
];

export const bulkStatusValidator = [
  body('applicationIds')
    .notEmpty().withMessage('Application IDs are required')
    .isArray({ min: 1, max: 50 }).withMessage('Application IDs must be an array with 1-50 items'),
  body('applicationIds.*')
    .isMongoId().withMessage('Each application ID must be a valid Mongo ID'),
  body('status')
    .notEmpty().withMessage('Status is required')
    .isIn(APPLICATION_STATUSES).withMessage(`Status must be one of: ${APPLICATION_STATUSES.join(', ')}`),
  body('statusNote')
    .optional()
    .trim()
    .isLength({ max: 1000 }).withMessage('Status note cannot exceed 1000 characters')
    .escape(),
];
