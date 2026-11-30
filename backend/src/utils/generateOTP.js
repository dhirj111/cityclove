// ============================================================
// CityClove — OTP Generator
// ============================================================

const crypto = require('crypto');

/**
 * Generates a cryptographically secure 6-digit OTP.
 * Returns a string with leading zeros preserved.
 */
const generateOTP = () => {
  // Generate a random number between 100000 and 999999
  const otp = crypto.randomInt(100000, 999999).toString();
  return otp;
};

module.exports = { generateOTP };
