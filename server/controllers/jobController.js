import mongoose from 'mongoose';
import Job from '../models/Job.js';
import User from '../models/User.js';
import Application from '../models/Application.js';
import JobReport from '../models/JobReport.js';
import { sendSuccess, sendError, sendPaginated } from '../utils/apiResponse.js';
import escapeRegex from '../utils/escapeRegex.js';
import createNotification from '../utils/createNotification.js';
import { expandLocationTerms } from '../utils/tnData.js';
import { getJobBloomFilter, invalidateJobBloomFilter } from '../utils/bloomFilter.js';
import { buildDistrictHopMap, normalizeDistrictName, scoreJobProximity } from '../utils/tnGeo.js';
import { translateJobTitleToTamil } from '../utils/translateTamil.js';
import {
  createWorkbook,
  addStyledSheet,
  sendWorkbookResponse,
  formatExcelDate,
  formatExcelSalary,
} from '../utils/excelExport.js';

const JOB_WRITABLE_FIELDS = [
  'title',
  'titleTa',
  'description',
  'requirements',
  'responsibilities',
  'benefits',
  'location',
  'district',
  'city',
  'category',
  'qualification',
  'isFresherFriendly',
  'isUrgent',
  'shift',
  'genderPreference',
  'perks',
  'requireCv',
  'contactOptions',
  'type',
  'salary',
  'skills',
  'experience',
  'education',
  'department',
  'positions',
  'deadline',
];

const COMPANY_POPULATE_FIELDS =
  'companyName companyLogo companyLocation companyIndustry verificationStatus firstName lastName';

const COMPANY_POPULATE_FULL =
  'companyName companyLogo companyWebsite companyLocation companySize companyAbout companyIndustry companyFounded verificationStatus firstName lastName avatar adAccessExpiresAt';

/**
 * Picks only allowed fields from the request body.
 */
const pickFields = (body, fields) => {
  const result = {};
  for (const field of fields) {
    if (body[field] !== undefined) {
      result[field] = body[field];
    }
  }
  return result;
};

/**
 * @desc    Create a new job listing
 * @route   POST /api/jobs
 * @access  Company only
 */
export const createJob = async (req, res, next) => {
  try {
    const isExpiredPlan =
      req.user.adAccessExpiresAt && new Date(req.user.adAccessExpiresAt) < new Date();
    if (!req.user.canPostJobs || isExpiredPlan) {
      return sendError(
        res,
        403,
        isExpiredPlan
          ? 'Your ad posting plan has expired. Complete payment and contact Admin to reactivate posting access.'
          : 'Ad posting access requires a paid plan. Pay Admin and request activation in User Settings.'
      );
    }

    const data = pickFields(req.body, JOB_WRITABLE_FIELDS);
    const perms = req.user.adPermissions || {};

    if (perms.maxJobs !== null && perms.maxJobs !== undefined) {
      const activeJobsCount = await Job.countDocuments({
        company: req.user._id,
        isActive: true,
      });
      if (activeJobsCount >= perms.maxJobs) {
        return sendError(
          res,
          403,
          `Job posting limit reached: your current plan allows up to ${perms.maxJobs} active job(s).`
        );
      }
    }

    if (data.district && !perms.allOverTN) {
      const norm = (val) => (normalizeDistrictName(val) || String(val || '').trim().toLowerCase());
      const targetDistrict = norm(data.district);

      if (Array.isArray(perms.allowedDistricts) && perms.allowedDistricts.length > 0) {
        const allowedSet = new Set(perms.allowedDistricts.map(norm));
        if (!allowedSet.has(targetDistrict)) {
          return sendError(
            res,
            403,
            `Your plan only allows posting in: ${perms.allowedDistricts.join(', ')}.`
          );
        }
      } else if (perms.maxDistricts !== null && perms.maxDistricts !== undefined) {
        const existingDistricts = await Job.distinct('district', {
          company: req.user._id,
          isActive: true,
        });
        const usedSet = new Set(existingDistricts.filter(Boolean).map(norm));
        if (!usedSet.has(targetDistrict) && usedSet.size >= perms.maxDistricts) {
          return sendError(
            res,
            403,
            `District limit reached: your plan allows posting in up to ${perms.maxDistricts} district(s).`
          );
        }
      }
    }

    if (data.isUrgent && perms.canUrgentJobs === false) {
      return sendError(res, 403, 'Your current plan does not include Urgent job tagging.');
    }

    data.company = req.user._id;
    // Trust-first rule: verified employers go live immediately; unverified wait for Admin approval
    data.approvalStatus = req.user.verificationStatus === 'verified' ? 'approved' : 'pending';
    if (!data.titleTa && data.title) {
      data.titleTa = await translateJobTitleToTamil(data.title);
    }

    const hasSalaryAmount =
      (data.salary?.min !== undefined && data.salary?.min !== null && data.salary?.min !== '') ||
      (data.salary?.max !== undefined && data.salary?.max !== null && data.salary?.max !== '');
    if (!data.salary?.negotiable && !hasSalaryAmount) {
      return sendError(res, 400, 'Please provide a salary amount or choose "As per experience / Interview".');
    }

    if (data.salary && data.salary.min != null && data.salary.max != null) {
      if (data.salary.max < data.salary.min) {
        return sendError(res, 400, 'Maximum salary must be greater than or equal to minimum salary.');
      }
    }

    if (data.deadline && new Date(data.deadline) <= new Date()) {
      return sendError(res, 400, 'Deadline must be a future date.');
    }

    if (req.user.adAccessExpiresAt) {
      const planExpiry = new Date(req.user.adAccessExpiresAt);
      if (!data.deadline || new Date(data.deadline) > planExpiry) {
        data.deadline = planExpiry;
      }
    }

    const job = await Job.create(data);

    const populatedJob = await Job.findById(job._id).populate(
      'company',
      COMPANY_POPULATE_FIELDS
    );

    invalidateJobBloomFilter();
    const message =
      job.approvalStatus === 'approved'
        ? 'Job published live'
        : 'Job submitted for Admin approval. Verify your company to publish jobs instantly.';
    sendSuccess(res, 201, { job: populatedJob }, message);
  } catch (error) {
    next(error);
  }
};

// Valid enum values for filter validation
const VALID_EXPERIENCE = ['entry', 'junior', 'mid', 'senior', 'lead', 'manager', 'any'];
const VALID_EDUCATION = ['none', 'high-school', 'bachelor', 'master', 'any'];

const SORT_OPTIONS = {
  newest: { isFeatured: -1, createdAt: -1 },
  oldest: { createdAt: 1 },
  'salary-high': { 'salary.max': -1, createdAt: -1 },
  'salary-low': { 'salary.min': 1, createdAt: -1 },
  deadline: { deadline: 1, createdAt: -1 },
  'most-applied': { applicationCount: -1, createdAt: -1 },
  'most-viewed': { views: -1, createdAt: -1 },
};

/**
 * Calculates a date threshold from a duration string (24h, 7d, 30d).
 */
const getPostedWithinThreshold = (value) => {
  const now = new Date();
  const match = value.match(/^(\d+)(h|d)$/);
  if (!match) return null;

  const amount = parseInt(match[1], 10);
  const unit = match[2];

  if (unit === 'h') return new Date(now.getTime() - amount * 60 * 60 * 1000);
  if (unit === 'd') return new Date(now.getTime() - amount * 24 * 60 * 60 * 1000);
  return null;
};

/**
 * @desc    Get all active jobs (public listing with advanced filters, search & pagination)
 * @route   GET /api/jobs
 * @access  Public
 */
export const getAllJobs = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 12));
    const skip = (page - 1) * limit;

    const filter = {
      isActive: true,
      approvalStatus: { $in: ['approved', null] },
    };

    const andClauses = [];

    // Optional company match when searching by employer name
    let matchedCompanyIds = [];
    if (req.query.search) {
      const searchTerms = expandLocationTerms(req.query.search);
      const companyRx = searchTerms.map((t) => new RegExp(escapeRegex(t), 'i'));
      const matchedCompanies = await User.find(
        { role: 'company', companyName: { $in: companyRx } },
        '_id'
      );
      matchedCompanyIds = matchedCompanies.map((c) => c._id);
    }

    // Bloom Filter fast pre-check: skip MongoDB regex scan if term is definitely absent
    if (req.query.search || req.query.location) {
      const bf = await getJobBloomFilter(Job);
      const termsToCheck = [
        ...expandLocationTerms(req.query.search),
        ...expandLocationTerms(req.query.location),
      ].filter((t) => t.length >= 3);

      const anySearchPossible =
        !req.query.search ||
        matchedCompanyIds.length > 0 ||
        expandLocationTerms(req.query.search).some((t) =>
          t.split(/\s+/).every((word) => word.length < 3 || bf.mightContain(word))
        );
      const anyLocPossible =
        !req.query.location ||
        expandLocationTerms(req.query.location).some((t) =>
          t.split(/\s+/).every((word) => word.length < 3 || bf.mightContain(word))
        );

      if (termsToCheck.length > 0 && (!anySearchPossible || !anyLocPossible)) {
        return sendPaginated(res, [], {
          page,
          limit,
          total: 0,
          totalPages: 0,
          bloomShortCircuit: true,
        });
      }
    }

    // Full-text search on title, description, location, district, city & company name (with TN aliases)
    if (req.query.search) {
      const terms = expandLocationTerms(req.query.search);
      const searchRegexes = terms.map((t) => new RegExp(escapeRegex(t), 'i'));
      const orConditions = searchRegexes.flatMap((rx) => [
        { title: rx },
        { titleTa: rx },
        { description: rx },
        { location: rx },
        { district: rx },
        { city: rx },
        { skills: rx },
      ]);
      if (matchedCompanyIds.length > 0) {
        orConditions.push({ company: { $in: matchedCompanyIds } });
      }
      andClauses.push({ $or: orConditions });
    }

    // Job type filter (comma-separated support)
    if (req.query.type) {
      const types = req.query.type.split(',').map((t) => t.trim().toLowerCase());
      filter.type = { $in: types };
    }

    // Location filter (partial match across location, district & city with TN aliases)
    if (req.query.location) {
      const terms = expandLocationTerms(req.query.location);
      const locRegexes = terms.map((t) => new RegExp(escapeRegex(t), 'i'));
      andClauses.push({
        $or: locRegexes.flatMap((rx) => [
          { location: rx },
          { district: rx },
          { city: rx },
        ]),
      });
    }

    // Tamil Nadu District, City, Category, Qualification & Fresher filters
    if (typeof req.query.district === 'string' && req.query.district.trim()) {
      const districts = req.query.district
        .split(',')
        .map((d) => new RegExp(`^${escapeRegex(d.trim())}$`, 'i'));
      filter.district = { $in: districts };
    }

    if (typeof req.query.city === 'string' && req.query.city.trim()) {
      filter.city = { $regex: escapeRegex(req.query.city.trim()), $options: 'i' };
    }

    if (typeof req.query.category === 'string' && req.query.category.trim()) {
      const categories = req.query.category.split(',').map((c) => c.trim()).filter(Boolean);
      if (categories.length > 0) filter.category = { $in: categories };
    }

    if (typeof req.query.qualification === 'string' && req.query.qualification.trim()) {
      const quals = req.query.qualification.split(',').map((q) => q.trim()).filter(Boolean);
      if (quals.length > 0) filter.qualification = { $in: quals };
    }

    if (req.query.fresher === 'true') {
      filter.isFresherFriendly = true;
    }

    if (req.query.walkIn === 'true') {
      filter['contactOptions.isWalkIn'] = true;
    }

    if (req.query.noCv === 'true') {
      filter.requireCv = false;
    }

    if (req.query.urgent === 'true') {
      filter.isUrgent = true;
    }

    if (typeof req.query.shift === 'string' && req.query.shift.trim()) {
      const shifts = req.query.shift.split(',').map((s) => s.trim()).filter(Boolean);
      if (shifts.length > 0) filter.shift = { $in: shifts };
    }

    if (typeof req.query.gender === 'string' && ['female', 'male'].includes(req.query.gender.trim())) {
      filter.genderPreference = { $in: [req.query.gender.trim(), 'any'] };
    }

    // Skills filter (supports both ?skill= and ?skills=, comma-separated, case-insensitive)
    const rawSkill = req.query.skill || req.query.skills;
    if (typeof rawSkill === 'string' && rawSkill.trim()) {
      const skillRegexes = rawSkill
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .map((s) => new RegExp(`^${escapeRegex(s)}$`, 'i'));
      if (skillRegexes.length > 0) {
        filter.skills = { $in: skillRegexes };
      }
    }

    // Salary range filters
    if (req.query.salaryMin) {
      const salaryMin = parseFloat(req.query.salaryMin);
      if (!isNaN(salaryMin)) filter['salary.min'] = { $gte: salaryMin };
    }

    if (req.query.salaryMax) {
      const salaryMax = parseFloat(req.query.salaryMax);
      if (!isNaN(salaryMax)) filter['salary.max'] = { $lte: salaryMax };
    }

    // Experience level filter (single or comma-separated enum validation)
    if (typeof req.query.experience === 'string' && req.query.experience.trim()) {
      const exps = req.query.experience
        .split(',')
        .map((e) => e.trim())
        .filter((e) => VALID_EXPERIENCE.includes(e));
      if (exps.length === 1) {
        filter.experience = exps[0];
      } else if (exps.length > 1) {
        filter.experience = { $in: exps };
      }
    }

    // Education level filter (single or comma-separated enum validation)
    if (typeof req.query.education === 'string' && req.query.education.trim()) {
      const edus = req.query.education
        .split(',')
        .map((e) => e.trim())
        .filter((e) => VALID_EDUCATION.includes(e));
      if (edus.length === 1) {
        filter.education = edus[0];
      } else if (edus.length > 1) {
        filter.education = { $in: edus };
      }
    }

    // Industry filter (single or comma-separated, requires User lookup for companyIndustry)
    if (typeof req.query.industry === 'string' && req.query.industry.trim()) {
      const industries = req.query.industry
        .split(',')
        .map((i) => i.trim())
        .filter(Boolean);
      if (industries.length > 0) {
        const companyUsers = await User.find(
          { role: 'company', companyIndustry: { $in: industries } },
          '_id'
        );
        const companyIds = companyUsers.map((u) => u._id);
        andClauses.push({ company: { $in: companyIds } });
      }
    }

    // Verified employers only filter
    if (req.query.verified === 'true') {
      const verifiedCompanies = await User.find(
        { role: 'company', verificationStatus: 'verified' },
        '_id'
      );
      andClauses.push({ company: { $in: verifiedCompanies.map((u) => u._id) } });
    }

    // Featured filter
    if (req.query.featured === 'true') {
      filter.isFeatured = true;
    }

    // Hide expired jobs & jobs from employers whose timed plan has expired
    const now = new Date();
    andClauses.push({
      $or: [
        { deadline: null },
        { deadline: { $exists: false } },
        { deadline: { $gte: now } },
      ],
    });
    const expiredCompanies = await User.find(
      { role: 'company', adAccessExpiresAt: { $ne: null, $lt: now } },
      '_id'
    );
    if (expiredCompanies.length > 0) {
      andClauses.push({ company: { $nin: expiredCompanies.map((u) => u._id) } });
    }

    // Has deadline (future deadline) filter
    if (req.query.hasDeadline === 'true') {
      filter.deadline = { $gte: now };
    }

    // Posted within filter (24h, 7d, 30d)
    if (req.query.postedWithin) {
      const threshold = getPostedWithinThreshold(req.query.postedWithin);
      if (threshold) filter.createdAt = { $gte: threshold };
    }

    if (andClauses.length > 0) {
      filter.$and = andClauses;
    }

    // Sort — validate against allowed list, default to newest (nearest uses geo + BFS hop)
    const isNearestRequested = req.query.sort === 'nearest';
    const originDistrict = normalizeDistrictName(req.query.originDistrict);
    const originCity = typeof req.query.originCity === 'string' ? req.query.originCity.trim() : '';
    const lat = req.query.lat !== undefined ? Number(req.query.lat) : NaN;
    const lng = req.query.lng !== undefined ? Number(req.query.lng) : NaN;
    const useNearest =
      isNearestRequested && (Boolean(originDistrict) || (Number.isFinite(lat) && Number.isFinite(lng)));

    if (useNearest) {
      const hopMap = buildDistrictHopMap(originDistrict);
      const allMatched = await Job.find(filter)
        .populate('company', COMPANY_POPULATE_FIELDS)
        .sort({ isFeatured: -1, createdAt: -1 })
        .lean();

      const scored = allMatched.map((job) => ({
        job,
        ...scoreJobProximity(job, { originDistrict, originCity, lat, lng, hopMap }),
      }));

      scored.sort((a, b) => {
        if (a.hopRank !== b.hopRank) return a.hopRank - b.hopRank;
        if (a.distanceKm != null && b.distanceKm != null && a.distanceKm !== b.distanceKm) {
          return a.distanceKm - b.distanceKm;
        }
        return new Date(b.job.createdAt) - new Date(a.job.createdAt);
      });

      const total = scored.length;
      const totalPages = Math.ceil(total / limit);
      const paged = scored.slice(skip, skip + limit).map(({ job, distanceKm }) => ({
        ...job,
        ...(distanceKm != null ? { distanceKm } : {}),
      }));

      return sendPaginated(res, paged, {
        page,
        totalPages,
        total,
        limit,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      });
    }

    const sortKey = SORT_OPTIONS[req.query.sort] ? req.query.sort : 'newest';
    const sortOption = SORT_OPTIONS[sortKey];

    const [jobs, total] = await Promise.all([
      Job.find(filter)
        .populate('company', COMPANY_POPULATE_FIELDS)
        .sort(sortOption)
        .skip(skip)
        .limit(limit),
      Job.countDocuments(filter),
    ]);

    const totalPages = Math.ceil(total / limit);

    sendPaginated(res, jobs, {
      page,
      totalPages,
      total,
      limit,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get aggregate job statistics for filter UI
 * @route   GET /api/jobs/stats
 * @access  Public
 */
export const getJobStats = async (req, res, next) => {
  try {
    const baseFilter = {
      isActive: true,
      approvalStatus: { $in: ['approved', null] },
    };

    const [
      totalJobs,
      typeCounts,
      experienceCounts,
      categoryCounts,
      topDistricts,
      fresherCount,
      topLocations,
      topSkills,
      salaryRange,
      totalCompanies,
      totalCandidates,
    ] = await Promise.all([
      Job.countDocuments(baseFilter),

      Job.aggregate([
        { $match: baseFilter },
        { $group: { _id: '$type', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),

      Job.aggregate([
        { $match: baseFilter },
        { $group: { _id: '$experience', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),

      Job.aggregate([
        { $match: baseFilter },
        { $group: { _id: '$category', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),

      Job.aggregate([
        { $match: { ...baseFilter, district: { $nin: [null, ''] } } },
        { $group: { _id: '$district', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 12 },
      ]),

      Job.countDocuments({ ...baseFilter, isFresherFriendly: true }),

      Job.aggregate([
        { $match: baseFilter },
        { $group: { _id: '$location', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 10 },
      ]),

      Job.aggregate([
        { $match: baseFilter },
        { $unwind: '$skills' },
        { $group: { _id: '$skills', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 20 },
      ]),

      Job.aggregate([
        { $match: { ...baseFilter, 'salary.min': { $exists: true } } },
        {
          $group: {
            _id: null,
            minSalary: { $min: '$salary.min' },
            maxSalary: { $max: '$salary.max' },
          },
        },
      ]),

      User.countDocuments({ role: 'company', isActive: true }),
      User.countDocuments({ role: 'candidate', isActive: true }),
    ]);

    const formatCounts = (arr) =>
      arr.reduce((acc, { _id, count }) => {
        if (_id) acc[_id] = count;
        return acc;
      }, {});

    sendSuccess(res, 200, {
      totalJobs,
      totalCompanies,
      totalCandidates,
      fresherCount,
      byType: formatCounts(typeCounts),
      byExperience: formatCounts(experienceCounts),
      byCategory: formatCounts(categoryCounts),
      topDistricts: topDistricts.map(({ _id, count }) => ({ district: _id, count })),
      topLocations: topLocations.map(({ _id, count }) => ({ location: _id, count })),
      topSkills: topSkills.map(({ _id, count }) => ({ skill: _id, count })),
      salaryRange: salaryRange[0]
        ? { min: salaryRange[0].minSalary, max: salaryRange[0].maxSalary }
        : { min: 0, max: 0 },
    }, 'Job statistics retrieved successfully');
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get a single job by slug (increments views for non-owners)
 * @route   GET /api/jobs/:slug
 * @access  Public (optionalAuth)
 */
export const getJobBySlug = async (req, res, next) => {
  try {
    const { slug } = req.params;

    // Accept either a slug or a Mongo ObjectId so legacy/missing-slug jobs stay reachable
    const lookup = mongoose.isValidObjectId(slug)
      ? { $or: [{ slug }, { _id: slug }] }
      : { slug };

    const job = await Job.findOne(lookup).populate('company', COMPANY_POPULATE_FULL);

    if (!job) {
      return sendError(res, 404, 'Job not found.');
    }

    const isOwner =
      req.user && job.company._id.toString() === req.user._id.toString();
    const isAdmin = req.user && req.user.role === 'admin';

    const isUnapproved = job.approvalStatus && job.approvalStatus !== 'approved';
    const isJobExpired = job.deadline && new Date(job.deadline) < new Date();
    const isPlanExpired =
      job.company?.adAccessExpiresAt &&
      new Date(job.company.adAccessExpiresAt) < new Date();
    if ((!job.isActive || isUnapproved || isJobExpired || isPlanExpired) && !isOwner && !isAdmin) {
      return sendError(res, 404, 'Job not found.');
    }

    // Increment views atomically — only for non-owner views
    if (!isOwner) {
      await Job.findByIdAndUpdate(job._id, { $inc: { views: 1 } });
    }

    sendSuccess(res, 200, { job }, 'Job retrieved successfully');
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get jobs posted by the logged-in company
 * @route   GET /api/jobs/my-jobs
 * @access  Company only
 */
export const getMyJobs = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 12));
    const skip = (page - 1) * limit;

    const filter = { company: req.user._id };

    if (req.query.status === 'active') {
      filter.isActive = true;
    } else if (req.query.status === 'inactive') {
      filter.isActive = false;
    }

    if (typeof req.query.search === 'string' && req.query.search.trim()) {
      const rx = new RegExp(escapeRegex(req.query.search.trim()), 'i');
      filter.$or = [
        { title: rx },
        { titleTa: rx },
        { location: rx },
        { district: rx },
        { city: rx },
        { department: rx },
      ];
    }

    if (typeof req.query.category === 'string' && req.query.category.trim()) {
      filter.category = req.query.category.trim();
    }

    if (typeof req.query.location === 'string' && req.query.location.trim()) {
      const locRx = new RegExp(escapeRegex(req.query.location.trim()), 'i');
      filter.$and = [
        ...(filter.$and || []),
        { $or: [{ location: locRx }, { district: locRx }, { city: locRx }] },
      ];
    }

    if (req.query.urgent === 'true') {
      filter.isUrgent = true;
    }

    const [jobs, total, totalJobs, activeJobs] = await Promise.all([
      Job.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Job.countDocuments(filter),
      Job.countDocuments({ company: req.user._id }),
      Job.countDocuments({ company: req.user._id, isActive: true }),
    ]);

    const totalPages = Math.ceil(total / limit);

    res.status(200).json({
      success: true,
      data: jobs,
      pagination: { page, totalPages, total, limit },
      totalJobs,
      activeJobs,
      inactiveJobs: totalJobs - activeJobs,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update a job listing
 * @route   PUT /api/jobs/:id
 * @access  Company only (owner) or Admin
 */
export const updateJob = async (req, res, next) => {
  try {
    const job = await Job.findById(req.params.id);

    if (!job) {
      return sendError(res, 404, 'Job not found.');
    }

    if (
      job.company.toString() !== req.user._id.toString() &&
      req.user.role !== 'admin'
    ) {
      return sendError(res, 403, "You don't have permission to update this job.");
    }

    const updates = pickFields(req.body, JOB_WRITABLE_FIELDS);
    if (updates.title && !updates.titleTa && updates.title !== job.title) {
      updates.titleTa = await translateJobTitleToTamil(updates.title);
    } else if (!job.titleTa && (updates.title || job.title)) {
      updates.titleTa = await translateJobTitleToTamil(updates.title || job.title);
    }

    if (updates.salary && updates.salary.min != null && updates.salary.max != null) {
      if (updates.salary.max < updates.salary.min) {
        return sendError(res, 400, 'Maximum salary must be greater than or equal to minimum salary.');
      }
    }

    if (updates.deadline && new Date(updates.deadline) <= new Date()) {
      return sendError(res, 400, 'Deadline must be a future date.');
    }

    Object.assign(job, updates);
    await job.save();

    const updatedJob = await Job.findById(job._id).populate(
      'company',
      COMPANY_POPULATE_FIELDS
    );

    invalidateJobBloomFilter();
    sendSuccess(res, 200, { job: updatedJob }, 'Job updated successfully');
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete a job listing with cascade
 * @route   DELETE /api/jobs/:id
 * @access  Company only (owner) or Admin
 */
export const deleteJob = async (req, res, next) => {
  try {
    const job = await Job.findById(req.params.id);

    if (!job) {
      return sendError(res, 404, 'Job not found.');
    }

    if (
      job.company.toString() !== req.user._id.toString() &&
      req.user.role !== 'admin'
    ) {
      return sendError(res, 403, "You don't have permission to delete this job.");
    }

    // Cascade delete dependent data (models may not exist yet)
    try {
      const Application = (await import('../models/Application.js')).default;
      await Application.deleteMany({ job: job._id });
    } catch { /* Model not yet created */ }

    try {
      const SavedJob = (await import('../models/SavedJob.js')).default;
      await SavedJob.deleteMany({ job: job._id });
    } catch { /* Model not yet created */ }

    try {
      const Notification = (await import('../models/Notification.js')).default;
      await Notification.deleteMany({ relatedJob: job._id });
    } catch { /* Model not yet created */ }

    await Job.findByIdAndDelete(job._id);
    invalidateJobBloomFilter();

    sendSuccess(res, 200, null, 'Job deleted successfully');
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Toggle job active status
 * @route   PATCH /api/jobs/:id/toggle
 * @access  Company only (owner)
 */
export const toggleJobStatus = async (req, res, next) => {
  try {
    const job = await Job.findById(req.params.id);

    if (!job) {
      return sendError(res, 404, 'Job not found.');
    }

    if (job.company.toString() !== req.user._id.toString()) {
      return sendError(res, 403, "You don't have permission to toggle this job.");
    }

    const wasActive = job.isActive;
    job.isActive = !job.isActive;
    await job.save();

    // Notify candidates when a job is deactivated
    if (wasActive && !job.isActive) {
      const activeStatuses = ['pending', 'reviewed', 'shortlisted', 'interviewed', 'offered'];
      const affectedApplications = await Application.find({
        job: job._id,
        status: { $in: activeStatuses },
      }).select('candidate');

      const notificationPromises = affectedApplications.map((app) =>
        createNotification({
          recipient: app.candidate,
          sender: req.user._id,
          type: 'job_deactivated',
          title: 'Job No Longer Active',
          message: `The position ${job.title} is no longer accepting applications`,
          link: '/candidate/applications',
          relatedJob: job._id,
          relatedApplication: app._id,
        })
      );
      Promise.all(notificationPromises).catch(() => {});
    }

    sendSuccess(
      res,
      200,
      { job },
      `Job ${job.isActive ? 'activated' : 'deactivated'} successfully`
    );
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get similar jobs based on skills, type, or location
 * @route   GET /api/jobs/:slug/similar
 * @access  Public
 */
export const getSimilarJobs = async (req, res, next) => {
  try {
    const { slug } = req.params;

    // Accept either a slug or a Mongo ObjectId to mirror getJobBySlug behavior.
    const lookup = mongoose.isValidObjectId(slug)
      ? { $or: [{ slug }, { _id: slug }] }
      : { slug };

    const targetJob = await Job.findOne(lookup);

    if (!targetJob) {
      return sendError(res, 404, 'Job not found.');
    }

    const similarJobs = await Job.aggregate([
      {
        $match: {
          _id: { $ne: targetJob._id },
          isActive: true,
          approvalStatus: { $in: ['approved', null] },
          $or: [
            { skills: { $in: targetJob.skills } },
            { type: targetJob.type },
            { location: targetJob.location },
          ],
        },
      },
      {
        $addFields: {
          matchingSkills: {
            $size: {
              $setIntersection: ['$skills', targetJob.skills],
            },
          },
        },
      },
      { $sort: { matchingSkills: -1, isFeatured: -1, createdAt: -1 } },
      { $limit: 4 },
    ]);

    // Populate company info on aggregation results
    const populatedJobs = await Job.populate(similarJobs, {
      path: 'company',
      select: COMPANY_POPULATE_FIELDS,
    });

    sendSuccess(res, 200, { jobs: populatedJobs }, 'Similar jobs retrieved successfully');
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Public teaser preview cards for logged-out visitors (NO contact info, salary, or description)
 * @route   GET /api/jobs/teasers
 * @access  Public
 */
export const getJobTeasers = async (req, res, next) => {
  try {
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 6, 1), 12);
    const jobs = await Job.find({
      isActive: true,
      approvalStatus: { $in: ['approved', null] },
    })
      .sort({ isFeatured: -1, createdAt: -1 })
      .limit(limit)
      .select('title titleTa district city category qualification type isFresherFriendly isUrgent createdAt company')
      .populate('company', 'verificationStatus')
      .lean();

    const teasers = jobs.map((j) => ({
      _id: j._id,
      title: j.title,
      titleTa: j.titleTa || '',
      district: j.district || '',
      city: j.city || '',
      category: j.category || 'other',
      qualification: j.qualification || 'any',
      type: j.type || 'full-time',
      isFresherFriendly: Boolean(j.isFresherFriendly),
      isUrgent: Boolean(j.isUrgent),
      isVerifiedEmployer: j.company?.verificationStatus === 'verified',
      createdAt: j.createdAt,
    }));

    sendSuccess(res, 200, teasers, 'Job teasers retrieved');
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Report a suspicious or invalid job listing
 * @route   POST /api/jobs/:id/report
 * @access  Authenticated
 */
export const reportJob = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { reason, description } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return sendError(res, 400, 'Invalid job ID.');
    }

    const allowedReasons = ['fake-job', 'scam-fee', 'wrong-salary', 'expired', 'inappropriate', 'other'];
    if (!allowedReasons.includes(reason)) {
      return sendError(res, 400, `Reason must be one of: ${allowedReasons.join(', ')}`);
    }

    const job = await Job.findById(id);
    if (!job) {
      return sendError(res, 404, 'Job not found.');
    }

    const existing = await JobReport.findOne({ job: id, reportedBy: req.user._id });
    if (existing) {
      return sendError(res, 409, 'You have already reported this job.');
    }

    const report = await JobReport.create({
      job: id,
      reportedBy: req.user._id,
      reason,
      description: typeof description === 'string' ? description.trim().slice(0, 1000) : undefined,
    });

    await Job.findByIdAndUpdate(id, { $inc: { reportCount: 1 } });

    sendSuccess(res, 201, { report }, 'Job reported successfully. Thank you for helping keep the platform safe.');
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Export all jobs & applicants for the logged-in employer as Excel (.xlsx)
 * @route   GET /api/jobs/my-jobs/export
 * @access  Company only
 */
export const exportMyJobsExcel = async (req, res, next) => {
  try {
    const jobs = await Job.find({ company: req.user._id }).sort({ createdAt: -1 }).lean();
    const jobIds = jobs.map((j) => j._id);
    const applications = await Application.find({ job: { $in: jobIds } })
      .populate('candidate', 'firstName lastName phone district city age gender maritalStatus qualification skills')
      .populate('job', 'title district')
      .sort({ createdAt: -1 })
      .lean();

    const wb = createWorkbook();
    addStyledSheet(
      wb,
      'My Jobs',
      [
        { header: 'Job Title', key: 'title', width: 28 },
        { header: 'District', key: 'district', width: 18 },
        { header: 'City / Area', key: 'city', width: 18 },
        { header: 'Category', key: 'category', width: 18 },
        { header: 'Type', key: 'type', width: 14 },
        { header: 'Salary', key: 'salary', width: 22 },
        { header: 'Positions', key: 'positions', width: 12 },
        { header: 'Status', key: 'status', width: 12 },
        { header: 'Approval', key: 'approval', width: 14 },
        { header: 'Views', key: 'views', width: 10 },
        { header: 'Applicants', key: 'applications', width: 12 },
        { header: 'Expires / Deadline', key: 'deadline', width: 16 },
        { header: 'Posted On', key: 'createdAt', width: 14 },
      ],
      jobs.map((j) => ({
        title: j.title,
        district: j.district || j.location || '',
        city: j.city || '',
        category: j.category || '',
        type: j.type || '',
        salary: formatExcelSalary(j.salary),
        positions: j.positions || 1,
        status: j.isActive ? 'Active' : 'Paused',
        approval: j.approvalStatus || 'approved',
        views: j.views || 0,
        applications: j.applicationCount || 0,
        deadline: formatExcelDate(j.deadline),
        createdAt: formatExcelDate(j.createdAt),
      }))
    );

    addStyledSheet(
      wb,
      'All Applicants',
      [
        { header: 'Job Title', key: 'jobTitle', width: 26 },
        { header: 'Job District', key: 'jobDistrict', width: 16 },
        { header: 'Candidate Name', key: 'name', width: 22 },
        { header: 'Phone', key: 'phone', width: 16 },
        { header: 'Candidate District', key: 'district', width: 18 },
        { header: 'Age', key: 'age', width: 8 },
        { header: 'Gender', key: 'gender', width: 10 },
        { header: 'Marital Status', key: 'maritalStatus', width: 14 },
        { header: 'Qualification', key: 'qualification', width: 18 },
        { header: 'Skills', key: 'skills', width: 26 },
        { header: 'Status', key: 'status', width: 14 },
        { header: 'Applied On', key: 'appliedAt', width: 14 },
        { header: 'Message / Note', key: 'coverLetter', width: 32 },
        { header: 'Employer Notes', key: 'employerNotes', width: 28 },
      ],
      applications.map((a) => {
        const c = a.candidate || {};
        return {
          jobTitle: a.job?.title || '',
          jobDistrict: a.job?.district || '',
          name: `${c.firstName || ''} ${c.lastName || ''}`.trim() || 'Candidate',
          phone: c.phone || '',
          district: [c.city, c.district].filter(Boolean).join(', '),
          age: c.age ?? '',
          gender: c.gender || '',
          maritalStatus: c.maritalStatus || '',
          qualification: c.qualification || '',
          skills: Array.isArray(c.skills) ? c.skills.join(', ') : '',
          status: a.status || '',
          appliedAt: formatExcelDate(a.createdAt),
          coverLetter: a.coverLetter || '',
          employerNotes: a.employerNotes || '',
        };
      })
    );

    const dateTag = new Date().toISOString().slice(0, 10);
    await sendWorkbookResponse(res, wb, `ThiranJobs-My-Jobs-${dateTag}.xlsx`);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Export a single job & its applicants as Excel (.xlsx)
 * @route   GET /api/jobs/:id/export
 * @access  Company (owner) or Admin
 */
export const exportJobExcel = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return sendError(res, 400, 'Invalid job ID.');
    }

    const job = await Job.findById(id).populate('company', 'companyName phone').lean();
    if (!job) {
      return sendError(res, 404, 'Job not found.');
    }
    if (req.user.role !== 'admin' && job.company?._id?.toString() !== req.user._id.toString()) {
      return sendError(res, 403, 'Not authorized to export this job.');
    }

    const applications = await Application.find({ job: job._id })
      .populate('candidate', 'firstName lastName phone district city age gender maritalStatus qualification skills')
      .sort({ createdAt: -1 })
      .lean();

    const wb = createWorkbook();
    addStyledSheet(
      wb,
      'Job Summary',
      [
        { header: 'Field', key: 'field', width: 22 },
        { header: 'Value', key: 'value', width: 42 },
      ],
      [
        { field: 'Job Title', value: job.title },
        { field: 'Company', value: job.company?.companyName || '' },
        { field: 'District', value: job.district || job.location || '' },
        { field: 'City / Area', value: job.city || '' },
        { field: 'Category', value: job.category || '' },
        { field: 'Employment Type', value: job.type || '' },
        { field: 'Salary', value: formatExcelSalary(job.salary) },
        { field: 'Openings', value: job.positions || 1 },
        { field: 'Gender Preference', value: job.genderPreference || 'any' },
        { field: 'Status', value: job.isActive ? 'Active' : 'Paused' },
        { field: 'Views', value: job.views || 0 },
        { field: 'Total Applicants', value: applications.length },
        { field: 'Deadline', value: formatExcelDate(job.deadline) },
        { field: 'Posted On', value: formatExcelDate(job.createdAt) },
      ]
    );

    addStyledSheet(
      wb,
      'Applicants',
      [
        { header: 'Candidate Name', key: 'name', width: 22 },
        { header: 'Phone', key: 'phone', width: 16 },
        { header: 'District / Area', key: 'district', width: 20 },
        { header: 'Age', key: 'age', width: 8 },
        { header: 'Gender', key: 'gender', width: 10 },
        { header: 'Marital Status', key: 'maritalStatus', width: 14 },
        { header: 'Qualification', key: 'qualification', width: 18 },
        { header: 'Skills', key: 'skills', width: 26 },
        { header: 'Application Status', key: 'status', width: 16 },
        { header: 'Applied On', key: 'appliedAt', width: 14 },
        { header: 'Candidate Note', key: 'coverLetter', width: 32 },
        { header: 'Employer Notes', key: 'employerNotes', width: 28 },
      ],
      applications.map((a) => {
        const c = a.candidate || {};
        return {
          name: `${c.firstName || ''} ${c.lastName || ''}`.trim() || 'Candidate',
          phone: c.phone || '',
          district: [c.city, c.district].filter(Boolean).join(', '),
          age: c.age ?? '',
          gender: c.gender || '',
          maritalStatus: c.maritalStatus || '',
          qualification: c.qualification || '',
          skills: Array.isArray(c.skills) ? c.skills.join(', ') : '',
          status: a.status || '',
          appliedAt: formatExcelDate(a.createdAt),
          coverLetter: a.coverLetter || '',
          employerNotes: a.employerNotes || '',
        };
      })
    );

    const safeSlug = String(job.slug || job._id).replace(/[^a-z0-9-_]/gi, '-').slice(0, 40);
    await sendWorkbookResponse(res, wb, `ThiranJobs-${safeSlug}-Applicants.xlsx`);
  } catch (error) {
    next(error);
  }
};
