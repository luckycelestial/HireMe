import { Router } from 'express';
import { TN_DISTRICTS, TN_JOB_CATEGORIES, TN_QUALIFICATIONS } from '../utils/tnData.js';
import { sendSuccess } from '../utils/apiResponse.js';

const router = Router();

/**
 * @desc    Get Tamil Nadu districts and cities (bilingual en/ta)
 * @route   GET /api/meta/locations
 * @access  Public
 */
router.get('/locations', (_req, res) => {
  sendSuccess(res, 200, { state: 'Tamil Nadu', districts: TN_DISTRICTS }, 'Locations retrieved');
});

/**
 * @desc    Get job categories and qualifications (bilingual en/ta)
 * @route   GET /api/meta/categories
 * @access  Public
 */
router.get('/categories', (_req, res) => {
  sendSuccess(
    res,
    200,
    { categories: TN_JOB_CATEGORIES, qualifications: TN_QUALIFICATIONS },
    'Categories retrieved'
  );
});

export default router;
