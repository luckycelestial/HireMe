import { body, param, query } from 'express-validator';
import { TN_CATEGORY_VALUES, TN_QUALIFICATION_VALUES } from '../utils/tnData.js';

const JOB_TYPES = ['full-time', 'part-time', 'remote', 'contract', 'internship', 'hybrid'];
const EXPERIENCE_LEVELS = ['entry', 'junior', 'mid', 'senior', 'lead', 'manager', 'any'];
const EDUCATION_LEVELS = ['none', 'high-school', 'bachelor', 'master', 'any'];
const CURRENCIES = ['INR', 'USD', 'EUR', 'GBP', 'TRY'];
const SALARY_PERIODS = ['hourly', 'monthly', 'yearly'];
const INDUSTRIES = [
  'technology', 'finance', 'healthcare', 'education', 'marketing',
  'retail', 'manufacturing', 'consulting', 'media', 'other',
];
const SORT_OPTIONS = ['nearest', 'newest', 'oldest', 'salary-high', 'salary-low', 'deadline', 'most-applied', 'most-viewed'];

export const createJobValidator = [
  body('title')
    .notEmpty().withMessage('Job title is required')
    .trim()
    .isLength({ min: 3, max: 150 }).withMessage('Title must be 3-150 characters')
    .escape(),
  body('titleTa')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 200 }).withMessage('Tamil title cannot exceed 200 characters'),
  body('description')
    .notEmpty().withMessage('Job description is required')
    .trim()
    .isLength({ min: 50, max: 10000 }).withMessage('Description must be 50-10000 characters')
    .escape(),
  body('requirements')
    .optional()
    .trim()
    .isLength({ max: 5000 }).withMessage('Requirements cannot exceed 5000 characters')
    .escape(),
  body('responsibilities')
    .optional()
    .trim()
    .isLength({ max: 5000 }).withMessage('Responsibilities cannot exceed 5000 characters')
    .escape(),
  body('benefits')
    .optional()
    .trim()
    .isLength({ max: 3000 }).withMessage('Benefits cannot exceed 3000 characters')
    .escape(),
  body('location')
    .notEmpty().withMessage('Location is required')
    .trim()
    .isLength({ max: 100 }).withMessage('Location cannot exceed 100 characters')
    .escape(),
  body('type')
    .notEmpty().withMessage('Job type is required')
    .isIn(JOB_TYPES).withMessage(`Job type must be one of: ${JOB_TYPES.join(', ')}`),
  body('salary.min')
    .optional()
    .isFloat({ min: 0 }).withMessage('Minimum salary must be a positive number'),
  body('salary.max')
    .optional()
    .isFloat({ min: 0 }).withMessage('Maximum salary must be a positive number')
    .custom((value, { req }) => {
      const min = req.body.salary?.min;
      if (min !== undefined && Number(value) < Number(min)) {
        throw new Error('Maximum salary must be greater than or equal to minimum salary');
      }
      return true;
    }),
  body('salary.currency')
    .optional()
    .isIn(CURRENCIES).withMessage(`Currency must be one of: ${CURRENCIES.join(', ')}`),
  body('salary.period')
    .optional()
    .isIn(SALARY_PERIODS).withMessage(`Salary period must be one of: ${SALARY_PERIODS.join(', ')}`),
  body('salary.note')
    .optional({ values: 'falsy' })
    .isString().trim().isLength({ max: 140 }).withMessage('Salary note cannot exceed 140 characters'),
  body('salary.negotiable')
    .optional()
    .isBoolean().withMessage('salary.negotiable must be a boolean'),
  body('salary')
    .custom((value) => {
      const hasMin = value?.min !== undefined && value?.min !== null && value?.min !== '';
      const hasMax = value?.max !== undefined && value?.max !== null && value?.max !== '';
      const isNegotiable = value?.negotiable === true;
      if (!isNegotiable && !hasMin && !hasMax) {
        throw new Error('Provide a salary amount or select "As per experience / Interview"');
      }
      return true;
    }),
  body('skills')
    .optional()
    .isArray({ min: 0, max: 15 }).withMessage('Skills must be an array of at most 15 items'),
  body('skills.*')
    .notEmpty().withMessage('Skill cannot be empty')
    .trim()
    .isLength({ max: 50 }).withMessage('Each skill cannot exceed 50 characters')
    .escape(),
  body('district')
    .optional({ values: 'falsy' })
    .isString().trim().isLength({ max: 80 }).withMessage('District cannot exceed 80 characters'),
  body('city')
    .optional({ values: 'falsy' })
    .isString().trim().isLength({ max: 80 }).withMessage('City cannot exceed 80 characters'),
  body('category')
    .optional({ values: 'falsy' })
    .isIn(TN_CATEGORY_VALUES).withMessage(`Category must be one of: ${TN_CATEGORY_VALUES.join(', ')}`),
  body('qualification')
    .optional({ values: 'falsy' })
    .isIn(TN_QUALIFICATION_VALUES).withMessage(`Qualification must be one of: ${TN_QUALIFICATION_VALUES.join(', ')}`),
  body('isFresherFriendly')
    .optional()
    .isBoolean().withMessage('isFresherFriendly must be a boolean'),
  body('isUrgent')
    .optional()
    .isBoolean().withMessage('isUrgent must be a boolean'),
  body('shift')
    .optional({ values: 'falsy' })
    .isIn(['day', 'night', 'rotational', 'flexible']).withMessage('Invalid shift'),
  body('genderPreference')
    .optional({ values: 'falsy' })
    .isIn(['any', 'female', 'male']).withMessage('Invalid gender preference'),
  body('perks.foodProvided').optional().isBoolean(),
  body('perks.accommodationProvided').optional().isBoolean(),
  body('perks.pfEsi').optional().isBoolean(),
  body('perks.travelAllowance').optional().isBoolean(),
  body('requireCv')
    .optional()
    .isBoolean().withMessage('requireCv must be a boolean'),
  body('contactOptions.allowPhone').optional().isBoolean(),
  body('contactOptions.phone').optional({ values: 'falsy' }).isString().trim().isLength({ max: 20 }),
  body('contactOptions.allowWhatsapp').optional().isBoolean(),
  body('contactOptions.whatsapp').optional({ values: 'falsy' }).isString().trim().isLength({ max: 20 }),
  body('contactOptions.allowEmail').optional().isBoolean(),
  body('contactOptions.email').optional({ values: 'falsy' }).isEmail().withMessage('Invalid contact email'),
  body('contactOptions.isWalkIn').optional().isBoolean(),
  body('contactOptions.walkInAddress').optional({ values: 'falsy' }).isString().trim().isLength({ max: 300 }),
  body('contactOptions.walkInTiming').optional({ values: 'falsy' }).isString().trim().isLength({ max: 120 }),
  body('experience')
    .optional()
    .isIn(EXPERIENCE_LEVELS).withMessage(`Experience must be one of: ${EXPERIENCE_LEVELS.join(', ')}`),
  body('education')
    .optional()
    .isIn(EDUCATION_LEVELS).withMessage(`Education must be one of: ${EDUCATION_LEVELS.join(', ')}`),
  body('department')
    .optional()
    .trim()
    .isLength({ max: 100 }).withMessage('Department cannot exceed 100 characters')
    .escape(),
  body('positions')
    .optional()
    .isInt({ min: 1, max: 100 }).withMessage('Positions must be between 1 and 100'),
  body('deadline')
    .optional()
    .isISO8601().withMessage('Deadline must be a valid date')
    .custom((value) => {
      if (new Date(value) <= new Date()) {
        throw new Error('Deadline must be a future date');
      }
      return true;
    }),
];

export const updateJobValidator = [
  body('title')
    .optional()
    .trim()
    .isLength({ min: 3, max: 150 }).withMessage('Title must be 3-150 characters')
    .escape(),
  body('titleTa')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 200 }).withMessage('Tamil title cannot exceed 200 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ min: 50, max: 10000 }).withMessage('Description must be 50-10000 characters')
    .escape(),
  body('requirements')
    .optional()
    .trim()
    .isLength({ max: 5000 }).withMessage('Requirements cannot exceed 5000 characters')
    .escape(),
  body('responsibilities')
    .optional()
    .trim()
    .isLength({ max: 5000 }).withMessage('Responsibilities cannot exceed 5000 characters')
    .escape(),
  body('benefits')
    .optional()
    .trim()
    .isLength({ max: 3000 }).withMessage('Benefits cannot exceed 3000 characters')
    .escape(),
  body('location')
    .optional()
    .trim()
    .isLength({ max: 100 }).withMessage('Location cannot exceed 100 characters')
    .escape(),
  body('type')
    .optional()
    .isIn(JOB_TYPES).withMessage(`Job type must be one of: ${JOB_TYPES.join(', ')}`),
  body('salary.min')
    .optional()
    .isFloat({ min: 0 }).withMessage('Minimum salary must be a positive number'),
  body('salary.max')
    .optional()
    .isFloat({ min: 0 }).withMessage('Maximum salary must be a positive number')
    .custom((value, { req }) => {
      const min = req.body.salary?.min;
      if (min !== undefined && Number(value) < Number(min)) {
        throw new Error('Maximum salary must be greater than or equal to minimum salary');
      }
      return true;
    }),
  body('salary.currency')
    .optional()
    .isIn(CURRENCIES).withMessage(`Currency must be one of: ${CURRENCIES.join(', ')}`),
  body('salary.period')
    .optional()
    .isIn(SALARY_PERIODS).withMessage(`Salary period must be one of: ${SALARY_PERIODS.join(', ')}`),
  body('salary.note')
    .optional({ values: 'falsy' })
    .isString().trim().isLength({ max: 140 }).withMessage('Salary note cannot exceed 140 characters'),
  body('salary.negotiable')
    .optional()
    .isBoolean().withMessage('salary.negotiable must be a boolean'),
  body('salary')
    .optional()
    .custom((value) => {
      const hasMin = value?.min !== undefined && value?.min !== null && value?.min !== '';
      const hasMax = value?.max !== undefined && value?.max !== null && value?.max !== '';
      const isNegotiable = value?.negotiable === true;
      if (!isNegotiable && !hasMin && !hasMax) {
        throw new Error('Provide a salary amount or select "As per experience / Interview"');
      }
      return true;
    }),
  body('skills')
    .optional()
    .isArray({ min: 0, max: 15 }).withMessage('Skills must be an array of at most 15 items'),
  body('district')
    .optional({ values: 'falsy' })
    .isString().trim().isLength({ max: 80 }).withMessage('District cannot exceed 80 characters'),
  body('city')
    .optional({ values: 'falsy' })
    .isString().trim().isLength({ max: 80 }).withMessage('City cannot exceed 80 characters'),
  body('category')
    .optional({ values: 'falsy' })
    .isIn(TN_CATEGORY_VALUES).withMessage(`Category must be one of: ${TN_CATEGORY_VALUES.join(', ')}`),
  body('qualification')
    .optional({ values: 'falsy' })
    .isIn(TN_QUALIFICATION_VALUES).withMessage(`Qualification must be one of: ${TN_QUALIFICATION_VALUES.join(', ')}`),
  body('isFresherFriendly')
    .optional()
    .isBoolean().withMessage('isFresherFriendly must be a boolean'),
  body('isUrgent')
    .optional()
    .isBoolean().withMessage('isUrgent must be a boolean'),
  body('shift')
    .optional({ values: 'falsy' })
    .isIn(['day', 'night', 'rotational', 'flexible']).withMessage('Invalid shift'),
  body('genderPreference')
    .optional({ values: 'falsy' })
    .isIn(['any', 'female', 'male']).withMessage('Invalid gender preference'),
  body('perks.foodProvided').optional().isBoolean(),
  body('perks.accommodationProvided').optional().isBoolean(),
  body('perks.pfEsi').optional().isBoolean(),
  body('perks.travelAllowance').optional().isBoolean(),
  body('requireCv')
    .optional()
    .isBoolean().withMessage('requireCv must be a boolean'),
  body('contactOptions.allowPhone').optional().isBoolean(),
  body('contactOptions.phone').optional({ values: 'falsy' }).isString().trim().isLength({ max: 20 }),
  body('contactOptions.allowWhatsapp').optional().isBoolean(),
  body('contactOptions.whatsapp').optional({ values: 'falsy' }).isString().trim().isLength({ max: 20 }),
  body('contactOptions.allowEmail').optional().isBoolean(),
  body('contactOptions.email').optional({ values: 'falsy' }).isEmail().withMessage('Invalid contact email'),
  body('contactOptions.isWalkIn').optional().isBoolean(),
  body('contactOptions.walkInAddress').optional({ values: 'falsy' }).isString().trim().isLength({ max: 300 }),
  body('contactOptions.walkInTiming').optional({ values: 'falsy' }).isString().trim().isLength({ max: 120 }),
  body('skills.*')
    .notEmpty().withMessage('Skill cannot be empty')
    .trim()
    .isLength({ max: 50 }).withMessage('Each skill cannot exceed 50 characters')
    .escape(),
  body('experience')
    .optional()
    .isIn(EXPERIENCE_LEVELS).withMessage(`Experience must be one of: ${EXPERIENCE_LEVELS.join(', ')}`),
  body('education')
    .optional()
    .isIn(EDUCATION_LEVELS).withMessage(`Education must be one of: ${EDUCATION_LEVELS.join(', ')}`),
  body('department')
    .optional()
    .trim()
    .isLength({ max: 100 }).withMessage('Department cannot exceed 100 characters')
    .escape(),
  body('positions')
    .optional()
    .isInt({ min: 1, max: 100 }).withMessage('Positions must be between 1 and 100'),
  body('deadline')
    .optional()
    .isISO8601().withMessage('Deadline must be a valid date')
    .custom((value) => {
      if (new Date(value) <= new Date()) {
        throw new Error('Deadline must be a future date');
      }
      return true;
    }),
];

export const jobQueryValidator = [
  query('search')
    .optional()
    .trim()
    .isLength({ max: 100 }).withMessage('Search query cannot exceed 100 characters'),
  query('type')
    .optional()
    .trim(),
  query('location')
    .optional()
    .trim()
    .isLength({ max: 100 }).withMessage('Location filter cannot exceed 100 characters'),
  query('skill')
    .optional()
    .trim(),
  query('skills')
    .optional()
    .trim(),
  query('salaryMin')
    .optional()
    .isFloat({ min: 0 }).withMessage('Minimum salary must be a positive number'),
  query('salaryMax')
    .optional()
    .isFloat({ min: 0 }).withMessage('Maximum salary must be a positive number'),
  query('experience')
    .optional()
    .custom((value) => {
      const items = String(value).split(',').map((v) => v.trim()).filter(Boolean);
      if (!items.every((v) => EXPERIENCE_LEVELS.includes(v))) {
        throw new Error(`Experience must be one of: ${EXPERIENCE_LEVELS.join(', ')}`);
      }
      return true;
    }),
  query('education')
    .optional()
    .custom((value) => {
      const items = String(value).split(',').map((v) => v.trim()).filter(Boolean);
      if (!items.every((v) => EDUCATION_LEVELS.includes(v))) {
        throw new Error(`Education must be one of: ${EDUCATION_LEVELS.join(', ')}`);
      }
      return true;
    }),
  query('industry')
    .optional()
    .custom((value) => {
      const items = String(value).split(',').map((v) => v.trim()).filter(Boolean);
      if (!items.every((v) => INDUSTRIES.includes(v))) {
        throw new Error(`Industry must be one of: ${INDUSTRIES.join(', ')}`);
      }
      return true;
    }),
  query('featured')
    .optional()
    .isBoolean().withMessage('Featured must be a boolean'),
  query('hasDeadline')
    .optional()
    .isBoolean().withMessage('hasDeadline must be a boolean'),
  query('fresher')
    .optional()
    .isBoolean().withMessage('fresher must be a boolean'),
  query('verified')
    .optional()
    .isBoolean().withMessage('verified must be a boolean'),
  query('district')
    .optional()
    .isString().trim().isLength({ max: 200 }),
  query('city')
    .optional()
    .isString().trim().isLength({ max: 100 }),
  query('category')
    .optional()
    .custom((value) => {
      const items = String(value).split(',').map((v) => v.trim()).filter(Boolean);
      if (!items.every((v) => TN_CATEGORY_VALUES.includes(v))) {
        throw new Error(`Category must be one of: ${TN_CATEGORY_VALUES.join(', ')}`);
      }
      return true;
    }),
  query('qualification')
    .optional()
    .custom((value) => {
      const items = String(value).split(',').map((v) => v.trim()).filter(Boolean);
      if (!items.every((v) => TN_QUALIFICATION_VALUES.includes(v))) {
        throw new Error(`Qualification must be one of: ${TN_QUALIFICATION_VALUES.join(', ')}`);
      }
      return true;
    }),
  query('postedWithin')
    .optional()
    .isIn(['24h', '7d', '30d']).withMessage("Posted within must be one of: '24h', '7d', '30d'"),
  query('sort')
    .optional()
    .isIn(SORT_OPTIONS).withMessage(`Sort must be one of: ${SORT_OPTIONS.join(', ')}`),
  query('page')
    .optional()
    .isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 50 }).withMessage('Limit must be between 1 and 50'),
];

export const reportJobValidator = [
  param('id').isMongoId().withMessage('Invalid job ID'),
  body('reason')
    .notEmpty().withMessage('Report reason is required')
    .isIn(['fake-job', 'scam-fee', 'wrong-salary', 'expired', 'inappropriate', 'other'])
    .withMessage('Invalid report reason'),
  body('description')
    .optional({ values: 'falsy' })
    .isString().trim().isLength({ max: 1000 }).escape(),
];
