// ============================================================
// CityClove — Notification Routes
// ============================================================

const express = require('express');
const router = express.Router();
const notificationController = require('../controllers/notificationController');
const { requireAuth } = require('../middleware/authMiddleware');

router.use(requireAuth);

router.get('/', notificationController.getNotifications);
router.get('/unread-count', notificationController.getUnreadCount);
router.post('/mark-read', notificationController.markAllRead);
router.delete('/:id', notificationController.deleteNotification);

module.exports = router;
