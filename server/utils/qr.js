const crypto = require('crypto');
const QRCode = require('qrcode');
const env = require('../config/env');

/**
 * Create a signed QR payload string for a registration ID.
 * Format: "<registrationId>.<hmacSha256Hex>"
 */
function signRegistrationToken(registrationId) {
  const idStr = String(registrationId);
  const sig = crypto
    .createHmac('sha256', env.qrSecret)
    .update(idStr)
    .digest('hex');
  return `${idStr}.${sig}`;
}

/**
 * Verify a signed QR token using timing-safe comparison and return the registrationId.
 * Returns null if invalid or tampered.
 */
function verifyRegistrationToken(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.trim().split('.');
  if (parts.length !== 2) return null;

  const [idStr, providedSig] = parts;
  if (!/^[a-fA-F0-9]{24}$/.test(idStr)) return null;
  if (!/^[a-fA-F0-9]{64}$/.test(providedSig)) return null;

  const expectedSig = crypto
    .createHmac('sha256', env.qrSecret)
    .update(idStr)
    .digest('hex');

  const providedBuf = Buffer.from(providedSig, 'hex');
  const expectedBuf = Buffer.from(expectedSig, 'hex');
  if (providedBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(providedBuf, expectedBuf)) return null;

  return idStr;
}

/**
 * Generate a PNG data URL QR code encoding the signed registration token.
 */
async function generateTicketQr(registrationId) {
  const qrToken = signRegistrationToken(registrationId);
  const qrDataUrl = await QRCode.toDataURL(qrToken, {
    width: 300,
    margin: 2,
    color: {
      dark: '#0f172a',
      light: '#ffffff',
    },
  });
  return { qrToken, qrDataUrl };
}

module.exports = {
  signRegistrationToken,
  verifyRegistrationToken,
  generateTicketQr,
};
