// ============================================================
// CityClove — Rate Limiters
// ============================================================

const rateLimit = require('express-rate-limit');

// General API rate limiter
const generalLimiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000, // 15 min
  max: process.env.NODE_ENV === 'development' ? 10000 : (parseInt(process.env.RATE_LIMIT_MAX) || 1000),
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: 'Too many requests, please try again later',
    code: 'RATE_LIMIT_EXCEEDED',
  },
});

// Stricter limiter for auth endpoints (OTP abuse prevention)
const authLimiter = rateLimit({
  windowMs: 10 * 60 * 1000, // 10 min
  max: process.env.NODE_ENV === 'development' ? 1000 : 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: 'Too many authentication attempts. Please wait 10 minutes.',
    code: 'AUTH_RATE_LIMIT_EXCEEDED',
  },
});

// Upload limiter
const uploadLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 min
  max: 10,
  message: {
    success: false,
    error: 'Too many uploads, please slow down',
    code: 'UPLOAD_RATE_LIMIT_EXCEEDED',
  },
});

module.exports = { generalLimiter, authLimiter, uploadLimiter };
