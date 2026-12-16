// ============================================================
// CityClove — Auth Controller
// ============================================================

const authService = require('../services/authService');
const { success, error, badRequest } = require('../utils/apiResponse');
const asyncWrapper = require('../middleware/asyncWrapper');

const setRefreshCookie = (res, refreshToken) => {
  res.cookie('refreshToken', refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  });
};

const requestOTP = asyncWrapper(async (req, res) => {
  const { mobile } = req.body;
  if (!mobile || !/^\d{10}$/.test(mobile)) {
    return badRequest(res, 'Valid 10-digit mobile number is required');
  }

  const { otp, isNewUser } = await authService.requestOTP(mobile);

  // Return demo OTP when SMS gateway is not configured so live Sign Up / Login works
  return success(res, { isNewUser, dev_otp: otp }, 'OTP sent successfully');
});

const verifyOTP = asyncWrapper(async (req, res) => {
  const { mobile, otp, city, displayName, username, isSeller } = req.body;
  if (!mobile || !otp) {
    return badRequest(res, 'Mobile and OTP are required');
  }

  try {
    const { accessToken, refreshToken, user, isNewUser } = await authService.verifyOTP(mobile, otp, city, {
      displayName,
      username,
      isSeller,
    });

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

const requestEmailOTP = asyncWrapper(async (req, res) => {
  const { email, purpose } = req.body;
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).trim())) {
    return badRequest(res, 'Valid email address is required');
  }

  try {
    const { isNewUser, needsSignup } = await authService.requestEmailOTP(email, purpose);
    if (needsSignup) {
      return success(
        res,
        { isNewUser: true, needsSignup: true },
        'Account not found. Please complete sign up.'
      );
    }
    return success(res, { isNewUser, needsSignup: false }, 'Verification code sent to your email');
  } catch (err) {
    return error(res, err.message || 'Failed to send verification email', 500, 'EMAIL_SEND_FAILED');
  }
});

const verifyEmailOTP = asyncWrapper(async (req, res) => {
  const { email, otp, city, displayName, username, isSeller } = req.body;
  if (!email || !otp) {
    return badRequest(res, 'Email and verification code are required');
  }

  try {
    const { accessToken, refreshToken, user, isNewUser } = await authService.verifyEmailOTP(
      email,
      otp,
      city,
      { displayName, username, isSeller }
    );
    setRefreshCookie(res, refreshToken);
    return success(res, { accessToken, user, isNewUser }, 'Authenticated successfully');
  } catch (err) {
    return error(res, err.message, 401, 'AUTH_FAILED');
  }
});

const googleAuth = asyncWrapper(async (req, res) => {
  const { credential, city, isSeller, mode, displayName, username } = req.body;
  if (!credential) {
    return badRequest(res, 'Google credential is required');
  }

  try {
    const result = await authService.googleAuth(
      credential,
      city || 'Indore',
      { isSeller, mode, displayName, username }
    );
    if (result.needsSignup) {
      return success(
        res,
        { needsSignup: true, isNewUser: true, googleProfile: result.googleProfile },
        'No account found for this Google email. Complete sign up to continue.'
      );
    }
    setRefreshCookie(res, result.refreshToken);
    return success(
      res,
      { accessToken: result.accessToken, user: result.user, isNewUser: result.isNewUser, needsSignup: false },
      'Authenticated with Google'
    );
  } catch (err) {
    return error(res, err.message || 'Google authentication failed', 401, 'GOOGLE_AUTH_FAILED');
  }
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

module.exports = {
  requestOTP,
  verifyOTP,
  requestEmailOTP,
  verifyEmailOTP,
  googleAuth,
  refreshToken,
  logout,
  completeProfile,
};
