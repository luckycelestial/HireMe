import crypto from 'crypto';
import WhatsappOtpSession from '../models/WhatsappOtpSession.js';
import User from '../models/User.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';
import { generateAccessToken, generateRefreshToken } from '../utils/generateToken.js';
import env from '../config/env.js';

const SESSION_TTL_MS = 5 * 60 * 1000;
const CODE_PATTERN = /\b(?:THIRAN|HIREME)[\s:-]*(\d{6})\b/i;

const getBusinessNumberDigits = () =>
  (process.env.WHATSAPP_BUSINESS_NUMBER || '').replace(/\D/g, '');

const hashVerificationCode = (code) =>
  crypto
    .createHash('sha256')
    .update(`wa:${String(code).trim()}:${env.JWT_SECRET}`)
    .digest('hex');

const normalizeIndianOrE164 = (raw) => {
  const digits = String(raw || '').replace(/\D/g, '');
  if (!digits) return null;
  if (digits.length === 10 && /^[6-9]/.test(digits)) return `+91${digits}`;
  return `+${digits}`;
};

const verifyWebhookSignature = (req) => {
  const appSecret = process.env.WHATSAPP_APP_SECRET;
  if (!appSecret) {
    return process.env.NODE_ENV !== 'production';
  }
  const signature = req.headers['x-hub-signature-256'];
  if (!signature || typeof signature !== 'string' || !req.rawBody) {
    return false;
  }
  const expected = `sha256=${crypto
    .createHmac('sha256', appSecret)
    .update(req.rawBody)
    .digest('hex')}`;

  const sigBuf = Buffer.from(signature);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expBuf);
};

const sendFreeConfirmationReply = async (toDigits, isTamil) => {
  const token = process.env.WHATSAPP_ACCESS_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  if (!token || !phoneNumberId || !toDigits) return;

  const text = isTamil
    ? 'சரிபார்ப்பு முடிந்தது! இப்போது ThiranJobs செயலிக்குத் திரும்பி வேலைகளைப் பார்க்கவும்.'
    : 'Verified! Return to ThiranJobs to continue browsing jobs.';

  try {
    await fetch(`https://graph.facebook.com/v21.0/${phoneNumberId}/messages`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to: toDigits,
        type: 'text',
        text: { body: text },
      }),
    });
  } catch {
    // Non-blocking: login still succeeds even if confirmation reply fails
  }
};

/**
 * @desc    Start a free user-initiated WhatsApp login/verification session
 * @route   POST /api/auth/whatsapp/start
 * @access  Public
 */
export const startWhatsappLogin = async (req, res, next) => {
  try {
    const businessNumber = getBusinessNumberDigits();
    const role = req.body?.role === 'company' ? 'company' : 'candidate';
    const preferredLanguage = req.body?.preferredLanguage === 'en' ? 'en' : 'ta';

    const sessionId = crypto.randomBytes(24).toString('hex');
    const code = String(crypto.randomInt(100000, 1000000));
    const codeHash = hashVerificationCode(code);
    const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

    await WhatsappOtpSession.create({
      sessionId,
      codeHash,
      role,
      preferredLanguage,
      status: 'pending',
      expiresAt,
    });

    const prefillText = `THIRAN ${code}`;
    const waUrl = businessNumber
      ? `https://wa.me/${businessNumber}?text=${encodeURIComponent(prefillText)}`
      : null;

    sendSuccess(
      res,
      201,
      {
        sessionId,
        code,
        prefillText,
        waUrl,
        expiresAt: expiresAt.toISOString(),
        configured: Boolean(businessNumber),
      },
      'WhatsApp verification session created'
    );
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Meta WhatsApp Cloud API webhook verification handshake
 * @route   GET /api/auth/whatsapp/webhook
 * @access  Public (Meta verification)
 */
export const verifyWhatsappWebhook = (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  const expectedToken = process.env.WHATSAPP_VERIFY_TOKEN;
  if (mode === 'subscribe' && expectedToken && token === expectedToken) {
    return res.status(200).send(String(challenge || ''));
  }
  return res.status(403).send('Forbidden');
};

/**
 * @desc    Receive incoming user-initiated WhatsApp messages (free service window)
 * @route   POST /api/auth/whatsapp/webhook
 * @access  Meta Cloud API webhook (HMAC verified)
 */
export const handleWhatsappWebhook = async (req, res) => {
  if (!verifyWebhookSignature(req)) {
    return res.status(401).json({ success: false, message: 'Invalid webhook signature' });
  }

  // Respond quickly to Meta so webhooks are not retried unnecessarily
  res.status(200).json({ success: true });

  try {
    const entries = Array.isArray(req.body?.entry) ? req.body.entry : [];
    for (const entry of entries) {
      const changes = Array.isArray(entry?.changes) ? entry.changes : [];
      for (const change of changes) {
        const messages = Array.isArray(change?.value?.messages) ? change.value.messages : [];
        for (const msg of messages) {
          const textBody = msg?.text?.body || '';
          const match = textBody.match(CODE_PATTERN);
          if (!match) continue;

          const code = match[1];
          const fromDigits = String(msg?.from || '').replace(/\D/g, '');
          const normalizedPhone = normalizeIndianOrE164(fromDigits);
          if (!normalizedPhone) continue;

          const codeHash = hashVerificationCode(code);
          const session = await WhatsappOtpSession.findOneAndUpdate(
            {
              codeHash,
              status: 'pending',
              expiresAt: { $gt: new Date() },
            },
            {
              $set: {
                status: 'verified',
                phone: normalizedPhone,
                verifiedAt: new Date(),
              },
            },
            { new: true }
          );

          if (session) {
            sendFreeConfirmationReply(fromDigits, session.preferredLanguage === 'ta');
          }
        }
      }
    }
  } catch (err) {
    console.error('[WhatsApp Webhook] Processing error:', err?.message || err);
  }
};

/**
 * @desc    Poll verification status and atomically issue HireMe JWT session once verified
 * @route   GET /api/auth/whatsapp/status/:sessionId
 * @access  Public (session-bound secret ID)
 */
export const getWhatsappLoginStatus = async (req, res, next) => {
  try {
    const { sessionId } = req.params;
    if (!sessionId || !/^[a-f0-9]{48}$/.test(sessionId)) {
      return sendError(res, 400, 'Invalid session ID.');
    }

    const existing = await WhatsappOtpSession.findOne({ sessionId });
    if (!existing) {
      return sendSuccess(res, 200, { status: 'expired' }, 'Session expired or not found');
    }

    if (existing.expiresAt <= new Date() && existing.status !== 'consumed') {
      return sendSuccess(res, 200, { status: 'expired' }, 'Session expired');
    }

    if (existing.status === 'pending') {
      return sendSuccess(res, 200, { status: 'pending' }, 'Waiting for WhatsApp message');
    }

    if (existing.status === 'consumed') {
      return sendSuccess(res, 200, { status: 'consumed' }, 'Session already used');
    }

    // Atomically consume verified session so tokens can only be issued once
    const session = await WhatsappOtpSession.findOneAndUpdate(
      {
        sessionId,
        status: 'verified',
        expiresAt: { $gt: new Date() },
      },
      {
        $set: {
          status: 'consumed',
          consumedAt: new Date(),
        },
      },
      { new: true }
    );

    if (!session || !session.phone) {
      return sendSuccess(res, 200, { status: 'expired' }, 'Session expired or already used');
    }

    const digits = session.phone.replace(/\D/g, '');
    const local10 = digits.length >= 10 ? digits.slice(-10) : digits;
    const phoneRegex = new RegExp(`${local10}$`);

    let user = await User.findOne({
      $or: [{ phone: session.phone }, { phone: local10 }, { phone: phoneRegex }],
    });

    let isNewUser = false;
    if (!user) {
      isNewUser = true;
      const randomPassword = crypto.randomBytes(24).toString('base64url');
      const syntheticEmail = `wa_${digits}@phone.hireme.local`;
      user = await User.create({
        firstName: 'ThiranJobs',
        lastName: 'User',
        email: syntheticEmail,
        password: randomPassword,
        role: session.role === 'company' ? 'company' : 'candidate',
        ...(session.role === 'company' ? { companyName: 'New Employer' } : {}),
        phone: session.phone,
        phoneVerified: true,
        authMethod: 'whatsapp',
        preferredLanguage: session.preferredLanguage || 'ta',
      });
    } else {
      if (!user.isActive) {
        return sendError(res, 403, 'Your account has been deactivated. Contact Admin.');
      }
      user.phoneVerified = true;
      if (session.preferredLanguage) {
        user.preferredLanguage = session.preferredLanguage;
      }
    }

    user.lastLoginAt = new Date();
    user.lastLoginIp = req.ip;
    await user.save();

    const accessToken = generateAccessToken(user._id, user.tokenVersion);
    const refreshToken = await generateRefreshToken(
      user._id,
      req.ip,
      req.headers['user-agent'],
      true
    );

    sendSuccess(
      res,
      200,
      {
        status: 'authenticated',
        user,
        accessToken,
        refreshToken,
        isNewUser,
      },
      isNewUser ? 'Account created & verified via WhatsApp' : 'Logged in via WhatsApp'
    );
  } catch (error) {
    next(error);
  }
};
