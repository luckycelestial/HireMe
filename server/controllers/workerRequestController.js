import WorkerRequest from '../models/WorkerRequest.js';
import User from '../models/User.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';
import createNotification from '../utils/createNotification.js';

/**
 * @desc    Submit a request for North Indian (Hindi) workers
 * @route   POST /api/worker-requests
 * @access  Company only
 */
export const createWorkerRequest = async (req, res, next) => {
  try {
    const {
      jobTitle,
      workerCount,
      district,
      city,
      salaryOffered,
      accommodationProvided,
      foodProvided,
      contactPhone,
      notes,
    } = req.body;

    if (!jobTitle || !String(jobTitle).trim()) {
      return sendError(res, 400, 'Please enter the job role needed.');
    }
    const countNum = Number(workerCount);
    if (!Number.isFinite(countNum) || countNum < 1 || countNum > 5000) {
      return sendError(res, 400, 'Worker count must be between 1 and 5000.');
    }
    if (!district || !String(district).trim()) {
      return sendError(res, 400, 'Please select or enter a district.');
    }

    const request = await WorkerRequest.create({
      company: req.user._id,
      requestType: 'north-indian-hindi',
      jobTitle: String(jobTitle).trim(),
      workerCount: countNum,
      district: String(district).trim(),
      city: city ? String(city).trim() : '',
      salaryOffered: salaryOffered ? String(salaryOffered).trim() : '',
      accommodationProvided: accommodationProvided !== false,
      foodProvided: Boolean(foodProvided),
      contactPhone: contactPhone ? String(contactPhone).trim() : req.user.phone || '',
      notes: notes ? String(notes).trim() : '',
    });

    const populated = await WorkerRequest.findById(request._id).populate(
      'company',
      'companyName firstName lastName phone district'
    );

    // Notify admins asynchronously
    User.find({ role: 'admin', isActive: { $ne: false } }, '_id')
      .then((admins) =>
        Promise.all(
          admins.map((admin) =>
            createNotification({
              recipient: admin._id,
              sender: req.user._id,
              type: 'system',
              title: 'New North Indian (Hindi) Worker Request',
              message: `${req.user.companyName || 'A company'} requested ${countNum} Hindi worker(s) for ${String(jobTitle).trim()} in ${String(district).trim()}.`,
              link: '/admin/dashboard',
            }).catch(() => {})
          )
        )
      )
      .catch(() => {});

    sendSuccess(
      res,
      201,
      { request: populated },
      'North Indian (Hindi) worker request submitted to Admin.'
    );
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all worker requests submitted by the logged-in company
 * @route   GET /api/worker-requests/mine
 * @access  Company only
 */
export const getMyWorkerRequests = async (req, res, next) => {
  try {
    const requests = await WorkerRequest.find({ company: req.user._id })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();
    sendSuccess(res, 200, { requests }, 'Worker requests retrieved');
  } catch (error) {
    next(error);
  }
};
