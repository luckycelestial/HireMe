import { body } from 'express-validator';

export const verificationValidator = [
  body('gstNumber')
    .optional({ values: 'falsy' })
    .isString().trim().isLength({ max: 30 }).withMessage('GST number cannot exceed 30 characters'),
  body('registrationNumber')
    .optional({ values: 'falsy' })
    .isString().trim().isLength({ max: 50 }).withMessage('Registration number cannot exceed 50 characters'),
  body('documentUrl')
    .optional({ values: 'falsy' })
    .isURL({ protocols: ['http', 'https'], require_protocol: true })
    .withMessage('Document URL must be a valid http/https URL')
    .isLength({ max: 500 }).withMessage('Document URL is too long'),
];
