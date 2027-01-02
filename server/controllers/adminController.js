import mongoose from 'mongoose';
import User from '../models/User.js';
import Job from '../models/Job.js';
import Application from '../models/Application.js';
import SavedJob from '../models/SavedJob.js';
import Notification from '../models/Notification.js';
import JobReport from '../models/JobReport.js';
import WorkerRequest from '../models/WorkerRequest.js';
import { sendSuccess, sendError, sendPaginated } from '../utils/apiResponse.js';
import escapeRegex from '../utils/escapeRegex.js';
import createNotification from '../utils/createNotification.js';
import {
  createWorkbook,
  addStyledSheet,
  sendWorkbookResponse,
  formatExcelDate,
  formatExcelSalary,
} from '../utils/excelExport.js';

/**
 * @desc    Get platform-wide admin dashboard statistics
 * @route   GET /api/admin/dashboard
 * @access  Admin only
 */
export const getAdminDashboard = async (req, res, next) => {
  try {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const sixtyDaysAgo = new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000);

    const [
      totalUsers,
      totalCandidates,
      totalCompanies,
      activeUsers,
      inactiveUsers,
      totalJobs,
      activeJobs,
      inactiveJobs,
      featuredJobs,
      totalApplications,
      applicationsByStatus,
      recentUsers,
      recentJobs,
      todayUsers,
      todayJobs,
      todayApplications,
      prevPeriodUsers,
      prevPeriodJobs,
      prevPeriodApplications,
      currentPeriodUsers,
      currentPeriodJobs,
      currentPeriodApplications,
      openReports,
      pendingVerifications,
      pendingJobApprovals,
      pendingWorkerRequests,
      recentWorkerRequests,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: 'candidate' }),
      User.countDocuments({ role: 'company' }),
      User.countDocuments({ isActive: true }),
      User.countDocuments({ isActive: false }),
      Job.countDocuments(),
      Job.countDocuments({ isActive: true }),
      Job.countDocuments({ isActive: false }),
      Job.countDocuments({ isFeatured: true }),
      Application.countDocuments(),
      Application.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      User.find()
        .sort({ createdAt: -1 })
        .limit(5)
        .select('firstName lastName role companyName phone email verificationStatus isActive createdAt'),
      Job.find()
        .sort({ createdAt: -1 })
        .limit(5)
        .select('title type location district city isActive approvalStatus createdAt')
        .populate('company', 'companyName verificationStatus'),
      User.countDocuments({ createdAt: { $gte: todayStart } }),
      Job.countDocuments({ createdAt: { $gte: todayStart } }),
      Application.countDocuments({ createdAt: { $gte: todayStart } }),
      User.countDocuments({ createdAt: { $gte: sixtyDaysAgo, $lt: thirtyDaysAgo } }),
      Job.countDocuments({ createdAt: { $gte: sixtyDaysAgo, $lt: thirtyDaysAgo } }),
      Application.countDocuments({ createdAt: { $gte: sixtyDaysAgo, $lt: thirtyDaysAgo } }),
      User.countDocuments({ createdAt: { $gte: thirtyDaysAgo } }),
      Job.countDocuments({ createdAt: { $gte: thirtyDaysAgo } }),
      Application.countDocuments({ createdAt: { $gte: thirtyDaysAgo } }),
      JobReport.countDocuments({ status: 'open' }),
      User.countDocuments({ role: 'company', verificationStatus: 'pending' }),
      Job.countDocuments({ approvalStatus: 'pending' }),
      WorkerRequest.countDocuments({ status: 'pending' }),
      WorkerRequest.find()
        .sort({ createdAt: -1 })
        .limit(15)
        .populate('company', 'companyName firstName lastName phone district')
        .lean(),
    ]);

    const calcGrowth = (current, previous) => {
      if (previous === 0) return current > 0 ? 100 : 0;
      return parseFloat((((current - previous) / previous) * 100).toFixed(1));
    };

    const statusMap = applicationsByStatus.reduce((acc, { _id, count }) => {
      acc[_id] = count;
      return acc;
    }, {});

    sendSuccess(res, 200, {
      totalUsers,
      totalCandidates,
      totalCompanies,
      activeUsers,
      inactiveUsers,
      totalJobs,
      activeJobs,
      inactiveJobs,
      featuredJobs,
      totalApplications,
      applicationsByStatus: statusMap,
      recentUsers,
      recentJobs,
      openReports,
      pendingVerifications,
      pendingJobApprovals,
      pendingWorkerRequests,
      recentWorkerRequests,
      moderationPending: openReports + pendingVerifications + pendingJobApprovals,
      todayStats: {
        users: todayUsers,
        jobs: todayJobs,
        applications: todayApplications,
      },
      growthRate: {
        users: calcGrowth(currentPeriodUsers, prevPeriodUsers),
        jobs: calcGrowth(currentPeriodJobs, prevPeriodJobs),
        applications: calcGrowth(currentPeriodApplications, prevPeriodApplications),
      },
    }, 'Admin dashboard data retrieved successfully');
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all users with filters, search, pagination & sorting
 * @route   GET /api/admin/users
 * @access  Admin only
 */
export const getAllUsers = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));
    const skip = (page - 1) * limit;

    const filter = {};

    if (req.query.role) {
      filter.role = req.query.role;
    }

    if (req.query.isActive !== undefined) {
      filter.isActive = req.query.isActive === 'true';
    }

    if (req.query.verificationStatus) {
      filter.verificationStatus = req.query.verificationStatus;
    }

    if (req.query.search) {
      const escaped = escapeRegex(req.query.search.trim());
      filter.$or = [
        { firstName: { $regex: escaped, $options: 'i' } },
        { lastName: { $regex: escaped, $options: 'i' } },
        { email: { $regex: escaped, $options: 'i' } },
        { companyName: { $regex: escaped, $options: 'i' } },
      ];
    }

    const SORT_OPTIONS = {
      newest: { createdAt: -1 },
      oldest: { createdAt: 1 },
      'name-asc': { firstName: 1, lastName: 1 },
      'name-desc': { firstName: -1, lastName: -1 },
    };

    const sortKey = SORT_OPTIONS[req.query.sort] ? req.query.sort : 'newest';
    const sortOption = SORT_OPTIONS[sortKey];

    const [users, total] = await Promise.all([
      User.find(filter)
        .select('-password')
        .sort(sortOption)
        .skip(skip)
        .limit(limit),
      User.countDocuments(filter),
    ]);

    const enrichedUsers = await Promise.all(
      users.map(async (user) => {
        const userObj = user.toObject();

        if (user.role === 'company') {
          userObj.jobCount = await Job.countDocuments({ company: user._id });
        }
        if (user.role === 'candidate') {
          userObj.applicationCount = await Application.countDocuments({ candidate: user._id });
        }

        return userObj;
      })
    );

    const totalPages = Math.ceil(total / limit);

    sendPaginated(res, enrichedUsers, {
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
 * @desc    Get single user full detail by ID
 * @route   GET /api/admin/users/:id
 * @access  Admin only
 */
export const getUserById = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).select('-password');

    if (!user) {
      return sendError(res, 404, 'User not found.');
    }

    const userObj = user.toObject();

    if (user.role === 'company') {
      userObj.jobCount = await Job.countDocuments({ company: user._id });
    }
    if (user.role === 'candidate') {
      userObj.applicationCount = await Application.countDocuments({ candidate: user._id });
    }

    userObj.lastLoginAt = user.lastLoginAt || null;
    userObj.accountAge = Math.floor(
      (Date.now() - new Date(user.createdAt).getTime()) / (1000 * 60 * 60 * 24)
    );

    sendSuccess(res, 200, { user: userObj }, 'User details retrieved successfully');
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Activate or deactivate a user account
 * @route   PATCH /api/admin/users/:id/status
 * @access  Admin only
 */
export const updateUserStatus = async (req, res, next) => {
  try {
    const { isActive } = req.body;

    if (typeof isActive !== 'boolean') {
      return sendError(res, 400, 'isActive must be a boolean value.');
    }

    if (req.params.id === req.user._id.toString()) {
      return sendError(res, 400, 'You cannot deactivate your own account');
    }

    const user = await User.findById(req.params.id).select('-password');

    if (!user) {
      return sendError(res, 404, 'User not found.');
    }

    user.isActive = isActive;
    await user.save();

    // Deactivating a company cascades to their jobs
    if (!isActive && user.role === 'company') {
      await Job.updateMany({ company: user._id }, { isActive: false });
    }

    await createNotification({
      recipient: user._id,
      sender: req.user._id,
      type: 'account_update',
      title: isActive ? 'Account Activated' : 'Account Deactivated',
      message: isActive
        ? 'Your account has been activated by an administrator.'
        : 'Your account has been deactivated by an administrator.',
    });

    sendSuccess(res, 200, { user }, `User ${isActive ? 'activated' : 'deactivated'} successfully`);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Change a user's role
 * @route   PATCH /api/admin/users/:id/role
 * @access  Admin only
 */
export const updateUserRole = async (req, res, next) => {
  try {
    const { role } = req.body;
    const validRoles = ['candidate', 'company', 'admin'];

    if (!role || !validRoles.includes(role)) {
      return sendError(res, 400, 'Valid role is required (candidate, company, admin).');
    }

    if (req.params.id === req.user._id.toString()) {
      return sendError(res, 400, 'You cannot change your own role');
    }

    const user = await User.findById(req.params.id).select('-password');

    if (!user) {
      return sendError(res, 404, 'User not found.');
    }

    // Last admin protection
    if (user.role === 'admin' && role !== 'admin') {
      const adminCount = await User.countDocuments({ role: 'admin' });
      if (adminCount <= 1) {
        return sendError(res, 400, 'Cannot change role. At least one admin must exist in the system.');
      }
    }

    user.role = role;
    await user.save();

    sendSuccess(res, 200, { user }, 'User role updated successfully');
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Grant or revoke paid job-posting (ad) access for a company
 * @route   PATCH /api/admin/users/:id/ad-access
 * @access  Admin only
 */
export const updateCompanyAdAccess = async (req, res, next) => {
  try {
    const {
      canPostJobs,
      durationDays,
      adAccessExpiresAt,
      planType,
      maxJobs,
      maxDistricts,
      allOverTN,
      allowedDistricts,
      canFeatureJobs,
      canUrgentJobs,
      adPaymentNote,
    } = req.body;
    if (typeof canPostJobs !== 'boolean') {
      return sendError(res, 400, 'canPostJobs must be a boolean.');
    }

    const user = await User.findById(req.params.id).select('-password');
    if (!user) {
      return sendError(res, 404, 'User not found.');
    }
    if (user.role !== 'company') {
      return sendError(res, 400, 'Ad posting access can only be configured for company accounts.');
    }

    user.canPostJobs = canPostJobs;
    if (adPaymentNote !== undefined) {
      user.adPaymentNote = String(adPaymentNote || '').trim();
    }

    if (canPostJobs) {
      if (durationDays) {
        user.adAccessExpiresAt = new Date(Date.now() + Number(durationDays) * 24 * 60 * 60 * 1000);
      } else if (adAccessExpiresAt) {
        user.adAccessExpiresAt = new Date(adAccessExpiresAt);
      } else {
        user.adAccessExpiresAt = null;
      }

      const isAllTN = Boolean(allOverTN) || planType === 'all-tn';
      const cleanedDistricts = Array.isArray(allowedDistricts)
        ? [...new Set(allowedDistricts.map((d) => String(d).trim()).filter(Boolean))]
        : [];

      user.adPermissions = {
        planType: planType || (isAllTN ? 'all-tn' : 'custom'),
        durationDays: durationDays ? Number(durationDays) : null,
        maxJobs: maxJobs === null || maxJobs === '' || maxJobs === undefined ? null : Number(maxJobs),
        maxDistricts: isAllTN
          ? 39
          : maxDistricts === null || maxDistricts === '' || maxDistricts === undefined
            ? null
            : Number(maxDistricts),
        allOverTN: isAllTN,
        allowedDistricts: isAllTN ? [] : cleanedDistricts,
        canFeatureJobs: Boolean(canFeatureJobs),
        canUrgentJobs: canUrgentJobs === undefined ? true : Boolean(canUrgentJobs),
        grantedAt: new Date(),
        grantedBy: req.user._id,
      };
    } else {
      user.adAccessExpiresAt = null;
      user.adPermissions = {
        ...(user.adPermissions?.toObject?.() || user.adPermissions || {}),
        planType: 'none',
      };
    }

    await user.save();

    const perms = user.adPermissions || {};
    const jobLimitText = perms.maxJobs != null ? `${perms.maxJobs} job(s)` : 'unlimited jobs';
    const districtLimitText = perms.allOverTN
      ? 'All Over Tamil Nadu'
      : perms.maxDistricts != null
        ? `${perms.maxDistricts} district(s)`
        : 'unlimited districts';

    await createNotification({
      recipient: user._id,
      sender: req.user._id,
      type: 'account_update',
      title: canPostJobs ? 'Ad Posting Plan Activated' : 'Ad Posting Access Paused',
      message: canPostJobs
        ? user.adAccessExpiresAt
          ? `Plan active (${jobLimitText}, ${districtLimitText}) until ${user.adAccessExpiresAt.toLocaleDateString('en-IN')}.`
          : `Plan active (${jobLimitText}, ${districtLimitText}).`
        : 'Your employer ad posting access has been paused by Admin.',
      link: '/company/jobs/create',
    }).catch(() => {});

    sendSuccess(
      res,
      200,
      { user },
      canPostJobs ? 'Employer plan & permissions updated' : 'Company ad posting access disabled'
    );
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete a user and cascade all related data
 * @route   DELETE /api/admin/users/:id
 * @access  Admin only
 */
export const deleteUser = async (req, res, next) => {
  try {
    if (req.params.id === req.user._id.toString()) {
      return sendError(res, 400, 'You cannot delete your own account');
    }

    const user = await User.findById(req.params.id);

    if (!user) {
      return sendError(res, 404, 'User not found.');
    }

    // Last admin protection
    if (user.role === 'admin') {
      const adminCount = await User.countDocuments({ role: 'admin' });
      if (adminCount <= 1) {
        return sendError(res, 400, 'Cannot delete the last admin account.');
      }
    }

    // Cascade deletions
    if (user.role === 'company') {
      const companyJobs = await Job.find({ company: user._id }).select('_id');
      const jobIds = companyJobs.map((j) => j._id);

      if (jobIds.length > 0) {
        await Application.deleteMany({ job: { $in: jobIds } });
        await SavedJob.deleteMany({ job: { $in: jobIds } });
        await Notification.deleteMany({ relatedJob: { $in: jobIds } });
      }
      await Job.deleteMany({ company: user._id });
    }

    if (user.role === 'candidate') {
      const candidateApps = await Application.find({
        candidate: user._id,
        status: { $ne: 'withdrawn' },
      }).select('job');

      if (candidateApps.length > 0) {
        const jobDecrementMap = new Map();
        for (const app of candidateApps) {
          const jId = app.job.toString();
          jobDecrementMap.set(jId, (jobDecrementMap.get(jId) || 0) + 1);
        }
        await Promise.all(
          Array.from(jobDecrementMap.entries()).map(([jId, dec]) =>
            Job.findByIdAndUpdate(
              jId,
              [{ $set: { applicationCount: { $max: [0, { $add: ['$applicationCount', -dec] }] } } }]
            )
          )
        );
      }

      await Application.deleteMany({ candidate: user._id });
      await SavedJob.deleteMany({ candidate: user._id });
    }

    await JobReport.deleteMany({ reportedBy: user._id });
    await Notification.deleteMany({ $or: [{ recipient: user._id }, { sender: user._id }] });
    await User.findByIdAndDelete(user._id);

    sendSuccess(res, 200, null, 'User and all related data deleted successfully');
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all jobs for admin management
 * @route   GET /api/admin/jobs
 * @access  Admin only
 */
export const getAllJobsAdmin = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));
    const skip = (page - 1) * limit;

    const filter = {};

    if (req.query.type) {
      filter.type = req.query.type;
    }

    if (req.query.isActive !== undefined) {
      filter.isActive = req.query.isActive === 'true';
    }

    if (req.query.verificationStatus) {
      filter.verificationStatus = req.query.verificationStatus;
    }

    if (req.query.isFeatured !== undefined) {
      filter.isFeatured = req.query.isFeatured === 'true';
    }

    if (req.query.approvalStatus) {
      filter.approvalStatus = req.query.approvalStatus;
    }

    if (req.query.location) {
      const escapedLocation = escapeRegex(req.query.location.trim());
      filter.$or = [
        { location: { $regex: escapedLocation, $options: 'i' } },
        { district: { $regex: escapedLocation, $options: 'i' } },
        { city: { $regex: escapedLocation, $options: 'i' } },
      ];
    }

    if (req.query.company && mongoose.Types.ObjectId.isValid(req.query.company)) {
      filter.company = new mongoose.Types.ObjectId(req.query.company);
    }

    if (req.query.expired === 'true') {
      filter.$and = [
        ...(filter.$and || []),
        {
          $or: [
            { isActive: false },
            { applicationDeadline: { $lt: new Date() } },
          ],
        },
      ];
    }

    const openReportJobIds = await JobReport.distinct('job', { status: 'open' });
    const flaggedSet = new Set(openReportJobIds.map((id) => id.toString()));

    if (req.query.flagged === 'true') {
      filter._id = { $in: openReportJobIds };
    }

    const SORT_OPTIONS = {
      newest: { createdAt: -1 },
      oldest: { createdAt: 1 },
      'name-asc': { title: 1 },
      'name-desc': { title: -1 },
    };

    const sortKey = SORT_OPTIONS[req.query.sort] ? req.query.sort : 'newest';
    const sortOption = SORT_OPTIONS[sortKey];

    const searchTerm = req.query.search?.trim();

    // Use aggregation when searching so we can match against the populated
    // company name as well as the job title/description in a single query.
    if (searchTerm) {
      const escaped = escapeRegex(searchTerm);
      const searchRegex = new RegExp(escaped, 'i');

      const pipeline = [
        { $match: filter },
        {
          $lookup: {
            from: 'users',
            localField: 'company',
            foreignField: '_id',
            as: 'company',
            pipeline: [
              {
                $project: {
                  companyName: 1,
                  companyLogo: 1,
                  verificationStatus: 1,
                  firstName: 1,
                  lastName: 1,
                  email: 1,
                },
              },
            ],
          },
        },
        { $unwind: { path: '$company', preserveNullAndEmptyArrays: true } },
        {
          $match: {
            $or: [
              { title: searchRegex },
              { description: searchRegex },
              { location: searchRegex },
              { district: searchRegex },
              { 'company.companyName': searchRegex },
            ],
          },
        },
        { $sort: sortOption },
      ];

      const [countResult, jobs] = await Promise.all([
        Job.aggregate([...pipeline, { $count: 'total' }]),
        Job.aggregate([...pipeline, { $skip: skip }, { $limit: limit }]),
      ]);

      const enrichedJobs = jobs.map((job) => ({
        ...job,
        isFlagged: flaggedSet.has(job._id.toString()),
      }));

      const total = countResult[0]?.total || 0;
      const totalPages = Math.ceil(total / limit);

      return sendPaginated(res, enrichedJobs, {
        page,
        totalPages,
        total,
        limit,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      });
    }

    const [jobs, total] = await Promise.all([
      Job.find(filter)
        .populate('company', 'companyName companyLogo verificationStatus firstName lastName email')
        .sort(sortOption)
        .skip(skip)
        .limit(limit),
      Job.countDocuments(filter),
    ]);

    const enrichedJobs = jobs.map((job) => {
      const obj = job.toObject();
      obj.isFlagged = flaggedSet.has(job._id.toString());
      return obj;
    });

    const totalPages = Math.ceil(total / limit);

    sendPaginated(res, enrichedJobs, {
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
 * @desc    Toggle featured status of a job
 * @route   PATCH /api/admin/jobs/:id/featured
 * @access  Admin only
 */
export const toggleJobFeatured = async (req, res, next) => {
  try {
    const job = await Job.findById(req.params.id);

    if (!job) {
      return sendError(res, 404, 'Job not found.');
    }

    job.isFeatured = !job.isFeatured;
    await job.save();

    const updatedJob = await Job.findById(job._id)
      .populate('company', 'companyName companyLogo firstName lastName');

    sendSuccess(
      res,
      200,
      { job: updatedJob },
      `Job ${job.isFeatured ? 'featured' : 'unfeatured'} successfully`
    );
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Toggle a job's active/inactive status (admin)
 * @route   PATCH /api/admin/jobs/:id/active
 * @access  Admin only
 */
export const toggleJobActive = async (req, res, next) => {
  try {
    const job = await Job.findById(req.params.id);

    if (!job) {
      return sendError(res, 404, 'Job not found.');
    }

    job.isActive = !job.isActive;
    await job.save();

    const updatedJob = await Job.findById(job._id)
      .populate('company', 'companyName companyLogo firstName lastName');

    sendSuccess(
      res,
      200,
      { job: updatedJob },
      `Job ${job.isActive ? 'activated' : 'deactivated'} successfully`
    );
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete any job with cascade (admin)
 * @route   DELETE /api/admin/jobs/:id
 * @access  Admin only
 */
export const deleteJobAdmin = async (req, res, next) => {
  try {
    const job = await Job.findById(req.params.id);

    if (!job) {
      return sendError(res, 404, 'Job not found.');
    }

    await Promise.all([
      Application.deleteMany({ job: job._id }),
      SavedJob.deleteMany({ job: job._id }),
      Notification.deleteMany({ relatedJob: job._id }),
    ]);

    await Job.findByIdAndDelete(job._id);

    sendSuccess(res, 200, null, 'Job and all related data deleted successfully');
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all applications for admin oversight
 * @route   GET /api/admin/applications
 * @access  Admin only
 */
export const getAllApplicationsAdmin = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));
    const skip = (page - 1) * limit;

    const filter = {};

    if (typeof req.query.status === 'string' && req.query.status) {
      filter.status = req.query.status;
    }

    if (typeof req.query.jobId === 'string' && mongoose.isValidObjectId(req.query.jobId)) {
      filter.job = new mongoose.Types.ObjectId(req.query.jobId);
    }

    if (typeof req.query.candidateId === 'string' && mongoose.isValidObjectId(req.query.candidateId)) {
      filter.candidate = new mongoose.Types.ObjectId(req.query.candidateId);
    }

    const searchTerm = req.query.search?.trim();
    const useAggregation = !!searchTerm;

    let applications;
    let total;

    if (useAggregation) {
      const escaped = escapeRegex(searchTerm);
      const searchRegex = new RegExp(escaped, 'i');

      const pipeline = [
        { $match: filter },
        {
          $lookup: {
            from: 'users',
            localField: 'candidate',
            foreignField: '_id',
            as: 'candidate',
            pipeline: [{ $project: { firstName: 1, lastName: 1, email: 1 } }],
          },
        },
        { $unwind: { path: '$candidate', preserveNullAndEmptyArrays: true } },
        {
          $lookup: {
            from: 'jobs',
            localField: 'job',
            foreignField: '_id',
            as: 'job',
            pipeline: [{ $project: { title: 1, slug: 1 } }],
          },
        },
        { $unwind: { path: '$job', preserveNullAndEmptyArrays: true } },
        {
          $lookup: {
            from: 'users',
            localField: 'company',
            foreignField: '_id',
            as: 'company',
            pipeline: [{ $project: { companyName: 1 } }],
          },
        },
        { $unwind: { path: '$company', preserveNullAndEmptyArrays: true } },
        {
          $match: {
            $or: [
              { 'candidate.firstName': searchRegex },
              { 'candidate.lastName': searchRegex },
              { 'candidate.email': searchRegex },
              { 'job.title': searchRegex },
              { 'company.companyName': searchRegex },
            ],
          },
        },
        { $sort: { createdAt: -1 } },
      ];

      const countPipeline = [...pipeline, { $count: 'total' }];
      const dataPipeline = [...pipeline, { $skip: skip }, { $limit: limit }];

      const [countResult, data] = await Promise.all([
        Application.aggregate(countPipeline),
        Application.aggregate(dataPipeline),
      ]);

      total = countResult[0]?.total || 0;
      applications = data;
    } else {
      [applications, total] = await Promise.all([
        Application.find(filter)
          .populate('job', 'title')
          .populate('candidate', 'firstName lastName email')
          .populate('company', 'companyName')
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit),
        Application.countDocuments(filter),
      ]);
    }

    const totalPages = Math.ceil(total / limit);

    sendPaginated(res, applications, {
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
 * @desc    Get detailed platform analytics
 * @route   GET /api/admin/analytics
 * @access  Admin only
 */
export const getPlatformAnalytics = async (req, res, next) => {
  try {
    const now = new Date();
    const twelveWeeksAgo = new Date(now.getTime() - 12 * 7 * 24 * 60 * 60 * 1000);

    const [
      userGrowth,
      jobTrends,
      applicationTrends,
      totalApplications,
      hiredApplications,
      topCompanies,
      topSkills,
      avgApplicationsPerJob,
      geographicDistribution,
      categoryDistribution,
    ] = await Promise.all([
      // User registrations per week, split by role
      User.aggregate([
        { $match: { createdAt: { $gte: twelveWeeksAgo } } },
        {
          $group: {
            _id: {
              week: { $isoWeek: '$createdAt' },
              year: { $isoWeekYear: '$createdAt' },
              role: '$role',
            },
            count: { $sum: 1 },
          },
        },
        { $sort: { '_id.year': 1, '_id.week': 1 } },
      ]),

      // Jobs posted per week
      Job.aggregate([
        { $match: { createdAt: { $gte: twelveWeeksAgo } } },
        {
          $group: {
            _id: {
              week: { $isoWeek: '$createdAt' },
              year: { $isoWeekYear: '$createdAt' },
            },
            count: { $sum: 1 },
          },
        },
        { $sort: { '_id.year': 1, '_id.week': 1 } },
      ]),

      // Applications per week
      Application.aggregate([
        { $match: { createdAt: { $gte: twelveWeeksAgo } } },
        {
          $group: {
            _id: {
              week: { $isoWeek: '$createdAt' },
              year: { $isoWeekYear: '$createdAt' },
            },
            count: { $sum: 1 },
          },
        },
        { $sort: { '_id.year': 1, '_id.week': 1 } },
      ]),

      Application.countDocuments(),
      Application.countDocuments({ status: 'hired' }),

      // Top 10 companies by job count
      Job.aggregate([
        {
          $group: {
            _id: '$company',
            jobCount: { $sum: 1 },
          },
        },
        { $sort: { jobCount: -1 } },
        { $limit: 10 },
        {
          $lookup: {
            from: 'users',
            localField: '_id',
            foreignField: '_id',
            as: 'companyInfo',
          },
        },
        { $unwind: '$companyInfo' },
        {
          $project: {
            _id: 1,
            jobCount: 1,
            companyName: '$companyInfo.companyName',
            companyLogo: '$companyInfo.companyLogo',
          },
        },
      ]),

      // Top skills in demand across active jobs
      Job.aggregate([
        { $match: { isActive: true } },
        { $unwind: '$skills' },
        { $group: { _id: '$skills', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 15 },
      ]),

      // Average applications per active job
      Job.aggregate([
        { $match: { isActive: true } },
        { $group: { _id: null, avgApplications: { $avg: '$applicationCount' } } },
      ]),

      // Top 10 locations by job count
      Job.aggregate([
        { $match: { isActive: true } },
        { $group: { _id: '$location', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 10 },
      ]),

      // Category breakdown
      Job.aggregate([
        { $group: { _id: '$category', count: { $sum: 1 }, activeCount: { $sum: { $cond: ['$isActive', 1, 0] } } } },
        { $sort: { count: -1 } },
        { $limit: 10 },
      ]),
    ]);

    const hiringSuccessRate = totalApplications > 0
      ? parseFloat(((hiredApplications / totalApplications) * 100).toFixed(1))
      : 0;

    sendSuccess(res, 200, {
      userGrowth,
      jobTrends,
      applicationTrends,
      hiringSuccessRate,
      topCompanies,
      topSkills: topSkills.map(({ _id, count }) => ({ skill: _id, count })),
      averageApplicationsPerJob: avgApplicationsPerJob[0]?.avgApplications
        ? parseFloat(avgApplicationsPerJob[0].avgApplications.toFixed(1))
        : 0,
      geographicDistribution: geographicDistribution.map(({ _id, count }) => ({
        location: _id,
        count,
      })),
      categoryDistribution: categoryDistribution.map(({ _id, count, activeCount }) => ({
        category: _id || 'Uncategorized',
        count,
        activeCount,
      })),
    }, 'Platform analytics retrieved successfully');
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get companies for verification queue
 * @route   GET /api/admin/verifications
 * @access  Admin only
 */
export const getCompanyVerifications = async (req, res, next) => {
  try {
    const status = typeof req.query.status === 'string' && req.query.status
      ? req.query.status
      : 'pending';
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));
    const skip = (page - 1) * limit;

    const filter = { role: 'company' };
    if (status !== 'all') {
      filter.verificationStatus = status;
    }

    const [companies, total] = await Promise.all([
      User.find(filter)
        .select('companyName companyLogo companyLocation companyIndustry email phone verificationStatus verificationDetails createdAt')
        .sort({ 'verificationDetails.submittedAt': -1, createdAt: -1 })
        .skip(skip)
        .limit(limit),
      User.countDocuments(filter),
    ]);

    sendPaginated(res, companies, {
      page,
      totalPages: Math.ceil(total / limit),
      total,
      limit,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Verify or reject an employer
 * @route   PATCH /api/admin/verifications/:companyId
 * @access  Admin only
 */
export const reviewCompanyVerification = async (req, res, next) => {
  try {
    const { companyId } = req.params;
    const { status, rejectionReason } = req.body;

    if (!['verified', 'rejected'].includes(status)) {
      return sendError(res, 400, "Status must be 'verified' or 'rejected'.");
    }

    const company = await User.findOne({ _id: companyId, role: 'company' });
    if (!company) {
      return sendError(res, 404, 'Company not found.');
    }

    company.verificationStatus = status;
    company.verificationDetails = {
      ...(company.verificationDetails || {}),
      reviewedAt: new Date(),
      reviewedBy: req.user._id,
      rejectionReason: status === 'rejected' ? (rejectionReason || 'Verification rejected') : undefined,
    };
    await company.save();

    createNotification({
      recipient: company._id,
      sender: req.user._id,
      type: 'account_update',
      title: status === 'verified' ? 'Company Verified' : 'Verification Rejected',
      message:
        status === 'verified'
          ? 'Your company account has been verified by an administrator.'
          : `Your verification was rejected: ${company.verificationDetails.rejectionReason}`,
      link: '/settings/profile',
    });

    sendSuccess(res, 200, { company }, `Company ${status} successfully`);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Approve or reject a job listing
 * @route   PATCH /api/admin/jobs/:id/approval
 * @access  Admin only
 */
export const reviewJobApproval = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { approvalStatus, rejectionReason } = req.body;

    if (!['approved', 'rejected'].includes(approvalStatus)) {
      return sendError(res, 400, "approvalStatus must be 'approved' or 'rejected'.");
    }

    const job = await Job.findById(id);
    if (!job) {
      return sendError(res, 404, 'Job not found.');
    }

    job.approvalStatus = approvalStatus;
    job.reviewedBy = req.user._id;
    job.reviewedAt = new Date();
    job.rejectionReason = approvalStatus === 'rejected' ? (rejectionReason || 'Rejected by moderator') : undefined;
    if (approvalStatus === 'rejected') {
      job.isActive = false;
    }
    await job.save();

    createNotification({
      recipient: job.company,
      sender: req.user._id,
      type: 'account_update',
      title: approvalStatus === 'approved' ? 'Job Approved' : 'Job Rejected',
      message:
        approvalStatus === 'approved'
          ? `Your job listing "${job.title}" has been approved and is live.`
          : `Your job listing "${job.title}" was rejected: ${job.rejectionReason}`,
      link: '/company/jobs',
      relatedJob: job._id,
    });

    sendSuccess(res, 200, { job }, `Job ${approvalStatus} successfully`);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get job reports for moderation
 * @route   GET /api/admin/reports
 * @access  Admin only
 */
export const getJobReports = async (req, res, next) => {
  try {
    const status = typeof req.query.status === 'string' && req.query.status
      ? req.query.status
      : 'open';
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));
    const skip = (page - 1) * limit;

    const filter = status === 'all' ? {} : { status };

    const [reports, total] = await Promise.all([
      JobReport.find(filter)
        .populate('job', 'title slug isActive approvalStatus company reportCount')
        .populate('reportedBy', 'firstName lastName email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      JobReport.countDocuments(filter),
    ]);

    sendPaginated(res, reports, {
      page,
      totalPages: Math.ceil(total / limit),
      total,
      limit,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Resolve or dismiss a job report
 * @route   PATCH /api/admin/reports/:id
 * @access  Admin only
 */
export const resolveJobReport = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, adminNote, deactivateJob } = req.body;

    if (!['reviewing', 'resolved', 'dismissed'].includes(status)) {
      return sendError(res, 400, "Status must be 'reviewing', 'resolved', or 'dismissed'.");
    }

    const report = await JobReport.findById(id);
    if (!report) {
      return sendError(res, 404, 'Report not found.');
    }

    report.status = status;
    if (typeof adminNote === 'string') {
      report.adminNote = adminNote.trim().slice(0, 1000);
    }
    if (status === 'resolved' || status === 'dismissed') {
      report.resolvedBy = req.user._id;
      report.resolvedAt = new Date();
    }
    await report.save();

    if (deactivateJob === true && report.job) {
      await Job.findByIdAndUpdate(report.job, {
        isActive: false,
        approvalStatus: 'rejected',
        rejectionReason: report.adminNote || 'Deactivated due to user report',
        reviewedBy: req.user._id,
        reviewedAt: new Date(),
      });
    }

    sendSuccess(res, 200, { report }, 'Report updated successfully');
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Export all platform data (Users, Jobs, Applications, Reports, Verifications) as Excel (.xlsx)
 * @route   GET /api/admin/export
 * @access  Admin only
 */
export const exportAllAdminDataExcel = async (req, res, next) => {
  try {
    const [users, jobs, applications, reports] = await Promise.all([
      User.find().sort({ createdAt: -1 }).lean(),
      Job.find().populate('company', 'companyName phone').sort({ createdAt: -1 }).lean(),
      Application.find()
        .populate('job', 'title district')
        .populate('company', 'companyName')
        .populate('candidate', 'firstName lastName phone district')
        .sort({ createdAt: -1 })
        .lean(),
      JobReport.find()
        .populate('job', 'title')
        .populate('reportedBy', 'firstName lastName phone')
        .sort({ createdAt: -1 })
        .lean(),
    ]);

    const wb = createWorkbook();

    addStyledSheet(
      wb,
      'Users',
      [
        { header: 'Name', key: 'name', width: 22 },
        { header: 'Phone', key: 'phone', width: 16 },
        { header: 'Role', key: 'role', width: 12 },
        { header: 'Company Name', key: 'companyName', width: 24 },
        { header: 'District', key: 'district', width: 18 },
        { header: 'City', key: 'city', width: 16 },
        { header: 'Age', key: 'age', width: 8 },
        { header: 'Gender', key: 'gender', width: 10 },
        { header: 'Marital Status', key: 'maritalStatus', width: 14 },
        { header: 'Qualification', key: 'qualification', width: 16 },
        { header: 'Verification', key: 'verificationStatus', width: 14 },
        { header: 'Account Status', key: 'isActive', width: 14 },
        { header: 'Can Post Jobs', key: 'canPostJobs', width: 14 },
        { header: 'Plan Type', key: 'planType', width: 12 },
        { header: 'Max Jobs', key: 'maxJobs', width: 10 },
        { header: 'Max Districts', key: 'maxDistricts', width: 14 },
        { header: 'Plan Expires', key: 'adAccessExpiresAt', width: 14 },
        { header: 'Joined', key: 'createdAt', width: 14 },
      ],
      users.map((u) => {
        const p = u.adPermissions || {};
        return {
          name: `${u.firstName || ''} ${u.lastName || ''}`.trim(),
          phone: u.phone || '',
          role: u.role || '',
          companyName: u.companyName || '',
          district: u.district || '',
          city: u.city || '',
          age: u.age ?? '',
          gender: u.gender || '',
          maritalStatus: u.maritalStatus || '',
          qualification: u.qualification || '',
          verificationStatus: u.role === 'company' ? u.verificationStatus || 'unverified' : '',
          isActive: u.isActive === false ? 'Suspended' : 'Active',
          canPostJobs: u.role === 'company' ? (u.canPostJobs ? 'Yes' : 'No') : '',
          planType: p.planType || '',
          maxJobs: p.maxJobs ?? '',
          maxDistricts: p.allOverTN ? 'All TN' : (p.maxDistricts ?? ''),
          adAccessExpiresAt: formatExcelDate(u.adAccessExpiresAt),
          createdAt: formatExcelDate(u.createdAt),
        };
      })
    );

    addStyledSheet(
      wb,
      'Jobs',
      [
        { header: 'Job Title', key: 'title', width: 28 },
        { header: 'Company', key: 'company', width: 24 },
        { header: 'Company Phone', key: 'companyPhone', width: 16 },
        { header: 'District', key: 'district', width: 18 },
        { header: 'City', key: 'city', width: 16 },
        { header: 'Category', key: 'category', width: 18 },
        { header: 'Type', key: 'type', width: 14 },
        { header: 'Salary', key: 'salary', width: 22 },
        { header: 'Positions', key: 'positions', width: 10 },
        { header: 'Active', key: 'isActive', width: 10 },
        { header: 'Approval', key: 'approvalStatus', width: 12 },
        { header: 'Featured', key: 'isFeatured', width: 10 },
        { header: 'Views', key: 'views', width: 10 },
        { header: 'Applications', key: 'applicationCount', width: 12 },
        { header: 'Deadline', key: 'deadline', width: 14 },
        { header: 'Posted On', key: 'createdAt', width: 14 },
      ],
      jobs.map((j) => ({
        title: j.title,
        company: j.company?.companyName || '',
        companyPhone: j.company?.phone || '',
        district: j.district || j.location || '',
        city: j.city || '',
        category: j.category || '',
        type: j.type || '',
        salary: formatExcelSalary(j.salary),
        positions: j.positions || 1,
        isActive: j.isActive ? 'Active' : 'Paused',
        approvalStatus: j.approvalStatus || 'approved',
        isFeatured: j.isFeatured ? 'Yes' : 'No',
        views: j.views || 0,
        applicationCount: j.applicationCount || 0,
        deadline: formatExcelDate(j.deadline),
        createdAt: formatExcelDate(j.createdAt),
      }))
    );

    addStyledSheet(
      wb,
      'Applications',
      [
        { header: 'Job Title', key: 'jobTitle', width: 26 },
        { header: 'Job District', key: 'jobDistrict', width: 16 },
        { header: 'Company', key: 'company', width: 22 },
        { header: 'Candidate Name', key: 'candidateName', width: 22 },
        { header: 'Candidate Phone', key: 'candidatePhone', width: 16 },
        { header: 'Candidate District', key: 'candidateDistrict', width: 18 },
        { header: 'Status', key: 'status', width: 14 },
        { header: 'Applied On', key: 'createdAt', width: 14 },
        { header: 'Note', key: 'coverLetter', width: 30 },
      ],
      applications.map((a) => ({
        jobTitle: a.job?.title || '',
        jobDistrict: a.job?.district || '',
        company: a.company?.companyName || '',
        candidateName: `${a.candidate?.firstName || ''} ${a.candidate?.lastName || ''}`.trim(),
        candidatePhone: a.candidate?.phone || '',
        candidateDistrict: a.candidate?.district || '',
        status: a.status || '',
        createdAt: formatExcelDate(a.createdAt),
        coverLetter: a.coverLetter || '',
      }))
    );

    addStyledSheet(
      wb,
      'Job Reports',
      [
        { header: 'Job Title', key: 'jobTitle', width: 26 },
        { header: 'Reporter Name', key: 'reporterName', width: 20 },
        { header: 'Reporter Phone', key: 'reporterPhone', width: 16 },
        { header: 'Reason', key: 'reason', width: 16 },
        { header: 'Details', key: 'description', width: 32 },
        { header: 'Status', key: 'status', width: 14 },
        { header: 'Reported On', key: 'createdAt', width: 14 },
      ],
      reports.map((r) => ({
        jobTitle: r.job?.title || '',
        reporterName: `${r.reportedBy?.firstName || ''} ${r.reportedBy?.lastName || ''}`.trim(),
        reporterPhone: r.reportedBy?.phone || '',
        reason: r.reason || '',
        description: r.description || '',
        status: r.status || '',
        createdAt: formatExcelDate(r.createdAt),
      }))
    );

    const companies = users.filter((u) => u.role === 'company');
    addStyledSheet(
      wb,
      'Company Verifications',
      [
        { header: 'Company Name', key: 'companyName', width: 24 },
        { header: 'Phone', key: 'phone', width: 16 },
        { header: 'Verification Status', key: 'verificationStatus', width: 18 },
        { header: 'GST Number', key: 'gstNumber', width: 20 },
        { header: 'Registration Number', key: 'registrationNumber', width: 22 },
        { header: 'Submitted On', key: 'submittedAt', width: 14 },
      ],
      companies.map((c) => ({
        companyName: c.companyName || `${c.firstName || ''} ${c.lastName || ''}`.trim(),
        phone: c.phone || '',
        verificationStatus: c.verificationStatus || 'unverified',
        gstNumber: c.verificationDetails?.gstNumber || '',
        registrationNumber: c.verificationDetails?.registrationNumber || '',
        submittedAt: formatExcelDate(c.verificationDetails?.submittedAt),
      }))
    );

    const workerRequests = await WorkerRequest.find()
      .populate('company', 'companyName firstName lastName phone')
      .sort({ createdAt: -1 })
      .lean();
    addStyledSheet(
      wb,
      'Hindi Worker Requests',
      [
        { header: 'Company', key: 'company', width: 24 },
        { header: 'Contact Phone', key: 'contactPhone', width: 16 },
        { header: 'Job Role', key: 'jobTitle', width: 24 },
        { header: 'Workers Needed', key: 'workerCount', width: 14 },
        { header: 'District', key: 'district', width: 18 },
        { header: 'City / Area', key: 'city', width: 16 },
        { header: 'Salary Offered', key: 'salaryOffered', width: 20 },
        { header: 'Accommodation', key: 'accommodation', width: 14 },
        { header: 'Food', key: 'food', width: 10 },
        { header: 'Status', key: 'status', width: 14 },
        { header: 'Notes', key: 'notes', width: 28 },
        { header: 'Requested On', key: 'createdAt', width: 14 },
      ],
      workerRequests.map((wr) => ({
        company: wr.company?.companyName || `${wr.company?.firstName || ''} ${wr.company?.lastName || ''}`.trim(),
        contactPhone: wr.contactPhone || wr.company?.phone || '',
        jobTitle: wr.jobTitle || '',
        workerCount: wr.workerCount || 1,
        district: wr.district || '',
        city: wr.city || '',
        salaryOffered: wr.salaryOffered || '',
        accommodation: wr.accommodationProvided ? 'Yes' : 'No',
        food: wr.foodProvided ? 'Yes' : 'No',
        status: wr.status || 'pending',
        notes: wr.notes || '',
        createdAt: formatExcelDate(wr.createdAt),
      }))
    );

    const dateTag = new Date().toISOString().slice(0, 10);
    await sendWorkbookResponse(res, wb, `ThiranJobs-All-Data-${dateTag}.xlsx`);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update status of a North Indian (Hindi) worker request
 * @route   PATCH /api/admin/worker-requests/:id
 * @access  Admin only
 */
export const updateWorkerRequestStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, adminNote } = req.body;
    const allowed = ['pending', 'contacted', 'fulfilled', 'closed'];
    if (!allowed.includes(status)) {
      return sendError(res, 400, `Status must be one of: ${allowed.join(', ')}`);
    }

    const request = await WorkerRequest.findById(id);
    if (!request) {
      return sendError(res, 404, 'Worker request not found.');
    }

    request.status = status;
    if (typeof adminNote === 'string') {
      request.adminNote = adminNote.trim().slice(0, 500);
    }
    request.handledBy = req.user._id;
    request.handledAt = new Date();
    await request.save();

    await createNotification({
      recipient: request.company,
      sender: req.user._id,
      type: 'system',
      title: `Hindi Worker Request: ${status.charAt(0).toUpperCase() + status.slice(1)}`,
      message: `Your request for ${request.workerCount} worker(s) (${request.jobTitle}) is now marked "${status}".`,
      link: '/company/dashboard',
    }).catch(() => {});

    sendSuccess(res, 200, { request }, 'Worker request updated');
  } catch (error) {
    next(error);
  }
};
