import { Router } from 'express';
import { whatsappStartLimiter } from '../middlewares/rateLimiter.js';
import {
  startWhatsappLogin,
  verifyWhatsappWebhook,
  handleWhatsappWebhook,
  getWhatsappLoginStatus,
} from '../controllers/whatsappAuthController.js';

const router = Router();

router.post('/start', whatsappStartLimiter, startWhatsappLogin);
router.get('/status/:sessionId', getWhatsappLoginStatus);

// Meta Cloud API webhook (user-initiated free service window)
router.get('/webhook', verifyWhatsappWebhook);
router.post('/webhook', handleWhatsappWebhook);

export default router;
