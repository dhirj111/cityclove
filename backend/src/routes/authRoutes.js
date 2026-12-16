// ============================================================
// CityClove — Auth Routes
// ============================================================

const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { requireAuth } = require('../middleware/authMiddleware');
const { authLimiter } = require('../middleware/rateLimiter');

router.post('/request-otp', authLimiter, authController.requestOTP);
router.post('/verify-otp', authLimiter, authController.verifyOTP);
router.post('/request-email-otp', authLimiter, authController.requestEmailOTP);
router.post('/verify-email-otp', authLimiter, authController.verifyEmailOTP);
router.post('/google', authLimiter, authController.googleAuth);
router.post('/refresh-token', authController.refreshToken);
router.post('/logout', requireAuth, authController.logout);
router.put('/profile', requireAuth, authController.completeProfile);

module.exports = router;
