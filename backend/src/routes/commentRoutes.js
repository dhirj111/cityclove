// ============================================================
// CityClove — Comment Routes
// ============================================================

const express = require('express');
const router = express.Router();
const commentController = require('../controllers/commentController');
const { requireAuth, optionalAuth } = require('../middleware/authMiddleware');

router.get('/post/:postId', optionalAuth, commentController.getComments);
router.post('/post/:postId', requireAuth, commentController.createComment);
router.delete('/:id', requireAuth, commentController.deleteComment);
router.post('/:id/like', requireAuth, commentController.likeComment);

module.exports = router;
