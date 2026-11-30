// ============================================================
// CityClove — Message Routes
// City Hall Chat + 1-on-1 Direct Messages & Business Enquiries
// ============================================================

const express = require('express');
const router = express.Router();
const messageController = require('../controllers/messageController');
const { requireAuth } = require('../middleware/authMiddleware');

// ── Direct Messages & Business Enquiries (specific routes first)
router.get('/conversations', requireAuth, messageController.getConversations);
router.post('/direct', requireAuth, messageController.sendDirect);
router.get('/thread/:partnerId', requireAuth, messageController.getThread);

// ── City Hall (Public Room per city)
router.get('/:city', requireAuth, messageController.getMessages);
router.post('/:city', requireAuth, messageController.createMessage);

module.exports = router;
