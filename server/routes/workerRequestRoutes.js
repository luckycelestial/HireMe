import { Router } from 'express';
import {
  createWorkerRequest,
  getMyWorkerRequests,
} from '../controllers/workerRequestController.js';
import { protect, requireRole } from '../middlewares/auth.js';

const router = Router();

router.use(protect, requireRole('company'));

router.post('/', createWorkerRequest);
router.get('/mine', getMyWorkerRequests);

export default router;
