// ============================================================
// CityClove — Post Routes
// ============================================================

const express = require('express');
const router = express.Router();
const postController = require('../controllers/postController');
const { requireAuth, optionalAuth } = require('../middleware/authMiddleware');

router.get('/feed/:city', optionalAuth, postController.getCityFeed);
router.get('/room/:roomId', optionalAuth, postController.getRoomFeed);
router.get('/user/:authorId', optionalAuth, postController.getUserPosts);

router.get('/:id', optionalAuth, postController.getPost);
router.post('/', requireAuth, postController.createPost);
router.delete('/:id', requireAuth, postController.deletePost);

router.post('/:id/like', requireAuth, postController.likePost);
router.post('/:id/repost', requireAuth, postController.repostPost);
router.post('/:id/bookmark', requireAuth, postController.bookmarkPost);

router.post('/poll/:id/vote', requireAuth, postController.votePoll);

module.exports = router;
