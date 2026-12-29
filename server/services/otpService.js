/**
 * Pluggable SMS OTP provider scaffold for HireMe Phone+OTP authentication.
 *
 * Supported providers (configured via server/.env):
 *   - OTP_PROVIDER=msg91     (recommended for India — requires MSG91_AUTH_KEY, MSG91_TEMPLATE_ID)
 *   - OTP_PROVIDER=twilio    (requires TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM_NUMBER)
 *   - OTP_PROVIDER=console   (development only — logs OTP locally; disabled in production)
 *
 * Security notes:
 *   - Never return the raw OTP in API responses.
 *   - Always hash stored OTPs with SHA-256 and enforce short TTL (5 min) + attempt limits.
 *   - Do not paste provider API keys in chat; place them directly in server/.env or Cloud Run secrets.
 */
import crypto from 'crypto';

export const OTP_TTL_MS = 5 * 60 * 1000;
export const OTP_MAX_ATTEMPTS = 5;

export function normalizeIndianPhone(input) {
  const digits = String(input || '').replace(/\D/g, '');
  if (digits.length === 10 && /^[6-9]/.test(digits)) return `+91${digits}`;
  if (digits.length === 12 && digits.startsWith('91') && /^[6-9]/.test(digits[2])) return `+${digits}`;
  return null;
}

export function generateOtpCode() {
  return String(crypto.randomInt(100000, 1000000));
}

export function hashOtp(phone, code) {
  return crypto
    .createHash('sha256')
    .update(`${phone}:${code}:${process.env.JWT_SECRET || 'hireme-otp'}`)
    .digest('hex');
}

export function isOtpConfigured() {
  const provider = (process.env.OTP_PROVIDER || '').toLowerCase();
  if (provider === 'msg91') {
    return Boolean(process.env.MSG91_AUTH_KEY && process.env.MSG91_TEMPLATE_ID);
  }
  if (provider === 'twilio') {
    return Boolean(
      process.env.TWILIO_ACCOUNT_SID &&
        process.env.TWILIO_AUTH_TOKEN &&
        process.env.TWILIO_FROM_NUMBER
    );
  }
  if (provider === 'console' && process.env.NODE_ENV !== 'production') {
    return true;
  }
  return false;
}

export async function sendOtpSms(phone, code) {
  const provider = (process.env.OTP_PROVIDER || '').toLowerCase();

  if (provider === 'console' && process.env.NODE_ENV !== 'production') {
    console.info(`[OTP:DEV] ${phone} -> ${code} (expires in 5m)`);
    return { delivered: true, provider: 'console' };
  }

  if (provider === 'msg91') {
    throw new Error('MSG91 SMS adapter ready to wire once MSG91_AUTH_KEY and MSG91_TEMPLATE_ID are set.');
  }

  if (provider === 'twilio') {
    throw new Error('Twilio SMS adapter ready to wire once TWILIO_* credentials are set.');
  }

  throw new Error('No SMS OTP provider is configured. Set OTP_PROVIDER in server/.env.');
}
