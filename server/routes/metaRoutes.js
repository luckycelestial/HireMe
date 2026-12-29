import { Router } from 'express';
import Location from '../models/Location.js';
import { TN_DISTRICTS, TN_JOB_CATEGORIES, TN_QUALIFICATIONS } from '../utils/tnData.js';
import { TN_DISTRICT_COORDS } from '../utils/tnGeo.js';
import { sendSuccess } from '../utils/apiResponse.js';

const router = Router();

/**
 * Ensures all 38 Tamil Nadu districts and their towns exist in MongoDB.
 */
async function ensureLocationsSeeded() {
  const count = await Location.countDocuments();
  if (count >= TN_DISTRICTS.length) return;

  const ops = TN_DISTRICTS.map((d, idx) => {
    const coords = TN_DISTRICT_COORDS[d.name];
    return {
      updateOne: {
        filter: { name: d.name },
        update: {
          $set: {
            name: d.name,
            nameTa: d.nameTa,
            state: 'Tamil Nadu',
            cities: d.cities,
            ...(coords ? { coordinates: { type: 'Point', coordinates: [coords[1], coords[0]] } } : {}),
            order: idx + 1,
          },
        },
        upsert: true,
      },
    };
  });
  await Location.bulkWrite(ops);
}

/**
 * @desc    Get Tamil Nadu districts and cities from MongoDB (bilingual en/ta)
 * @route   GET /api/meta/locations
 * @access  Public
 */
router.get('/locations', async (req, res, next) => {
  try {
    await ensureLocationsSeeded();

    const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
    const allDistricts = await Location.find({ state: 'Tamil Nadu' })
      .sort({ order: 1, name: 1 })
      .select('name nameTa cities -_id')
      .lean();

    const districts = q
      ? allDistricts.filter(
          (d) =>
            d.name.toLowerCase().includes(q) ||
            d.nameTa.includes(q) ||
            (d.cities || []).some((c) => c.toLowerCase().includes(q))
        )
      : allDistricts;

    sendSuccess(res, 200, { state: 'Tamil Nadu', districts }, 'Locations retrieved');
  } catch (err) {
    next(err);
  }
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
