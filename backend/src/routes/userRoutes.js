// ============================================================
// CityClove — User Routes
// ============================================================

const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { requireAuth, optionalAuth } = require('../middleware/authMiddleware');

router.get('/check-username', userController.checkUsername);
router.get('/:username', optionalAuth, userController.getProfile);
router.put('/', requireAuth, userController.updateProfile);
router.post('/:id/follow', requireAuth, userController.followUser);
router.delete('/:id/follow', requireAuth, userController.unfollowUser);
router.get('/:id/followers', userController.getFollowers);
router.get('/:id/following', userController.getFollowing);

module.exports = router;
