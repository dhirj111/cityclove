// ============================================================
// CityClove — Room Routes
// ============================================================

const express = require('express');
const router = express.Router();
const roomController = require('../controllers/roomController');
const { requireAuth, optionalAuth } = require('../middleware/authMiddleware');

router.get('/', optionalAuth, roomController.getRooms);
router.get('/:id', optionalAuth, roomController.getRoom);
router.post('/:id/join', requireAuth, roomController.joinRoom);
router.post('/:id/leave', requireAuth, roomController.leaveRoom);

module.exports = router;
