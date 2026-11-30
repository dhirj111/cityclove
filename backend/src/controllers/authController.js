// ============================================================
// CityClove — Auth Controller
// ============================================================

const authService = require('../services/authService');
const { success, error, badRequest } = require('../utils/apiResponse');
const asyncWrapper = require('../middleware/asyncWrapper');

const requestOTP = asyncWrapper(async (req, res) => {
  const { mobile } = req.body;
  if (!mobile || !/^\d{10}$/.test(mobile)) {
    return badRequest(res, 'Valid 10-digit mobile number is required');
  }

  const { otp, isNewUser } = await authService.requestOTP(mobile);

  // In production, we would integrate SMS gateway here (Twilio, Gupshup, MSG91)
  // For now, we return it in dev/demo mode or rely on server console log
  return success(res, { isNewUser, dev_otp: process.env.NODE_ENV === 'development' ? otp : undefined }, 'OTP sent successfully');
});

const verifyOTP = asyncWrapper(async (req, res) => {
  const { mobile, otp, city } = req.body;
  if (!mobile || !otp) {
    return badRequest(res, 'Mobile and OTP are required');
  }

  try {
    const { accessToken, refreshToken, user, isNewUser } = await authService.verifyOTP(mobile, otp, city);

    // Set refresh token in HttpOnly cookie
    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });

    return success(res, { accessToken, user, isNewUser }, 'Authenticated successfully');
  } catch (err) {
    return error(res, err.message, 401, 'AUTH_FAILED');
  }
});

const refreshToken = asyncWrapper(async (req, res) => {
  const token = req.cookies.refreshToken || req.body.refreshToken;
  if (!token) return error(res, 'Refresh token required', 401, 'TOKEN_REQUIRED');

  try {
    const { accessToken, refreshToken: newRefreshToken } = await authService.refreshTokens(token);
    
    res.cookie('refreshToken', newRefreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    return success(res, { accessToken }, 'Token refreshed');
  } catch (err) {
    return error(res, err.message, 401, 'INVALID_TOKEN');
  }
});

const logout = asyncWrapper(async (req, res) => {
  if (req.user && req.user.id) {
    await authService.logout(req.user.id);
  }
  res.clearCookie('refreshToken');
  return success(res, null, 'Logged out successfully');
});

const completeProfile = asyncWrapper(async (req, res) => {
  const { username, displayName, avatar, isAnonymous, bio, city } = req.body;
  const userId = req.user.id; // from authMiddleware

  try {
    const user = await authService.updateProfile(userId, { username, displayName, avatar, isAnonymous, bio, city });
    return success(res, { user }, 'Profile updated');
  } catch (err) {
    return badRequest(res, err.message);
  }
});

module.exports = { requestOTP, verifyOTP, refreshToken, logout, completeProfile };
