// ============================================================
// CityClove — Post & Feed Controller
// ============================================================

const postService = require('../services/postService');
const feedService = require('../services/feedService');
const pollRepository = require('../repositories/pollRepository');
const { success, error, badRequest, paginate } = require('../utils/apiResponse');
const asyncWrapper = require('../middleware/asyncWrapper');

// ── Feed ──────────────────────────────────────────────────────

const getCityFeed = asyncWrapper(async (req, res) => {
  const city = req.params.city || req.user?.city;
  const { tab = 'latest', page = 1, limit = 20 } = req.query;
  const userId = req.user ? req.user.id : null;

  if (!city) return badRequest(res, 'City is required');

  const data = await feedService.getFeed({ city, tab, page, limit, userId });
  return success(res, data.posts, 'Feed fetched', 200, paginate(data.page, data.limit, data.total));
});

const getRoomFeed = asyncWrapper(async (req, res) => {
  const { roomId } = req.params;
  const { page = 1, limit = 20 } = req.query;
  const userId = req.user ? req.user.id : null;

  const data = await feedService.getRoomFeed({ roomId, page, limit, userId });
  return success(res, data.posts, 'Room feed fetched', 200, paginate(data.page, data.limit, data.total));
});

const getUserPosts = asyncWrapper(async (req, res) => {
  const { authorId } = req.params;
  const { type, page = 1, limit = 20 } = req.query; // type: media, liked, all
  const userId = req.user ? req.user.id : null;

  const data = await feedService.getUserPosts({ authorId, type, page, limit, userId });
  return success(res, data.posts, 'User posts fetched', 200, paginate(data.page, data.limit, 100)); // total approximated for now
});

// ── Post Operations ───────────────────────────────────────────

const getPost = asyncWrapper(async (req, res) => {
  const { id } = req.params;
  const userId = req.user ? req.user.id : null;
  try {
    const post = await postService.getPost(id, userId);
    return success(res, { post });
  } catch (err) {
    return error(res, err.message, 404, 'POST_NOT_FOUND');
  }
});

const createPost = asyncWrapper(async (req, res) => {
  const author = req.user.id;
  const city = req.user.city;
  const { type, content, images, hashtags, room, poll, isAnonymous } = req.body;

  if (!content && (!images || images.length === 0) && type !== 'poll') {
    return badRequest(res, 'Post must contain content or media');
  }

  const post = await postService.createPost({
    author, city, type, content, images, hashtags, room, poll, isAnonymous
  });

  return success(res, { post }, 'Post created successfully', 201);
});

const deletePost = asyncWrapper(async (req, res) => {
  try {
    await postService.deletePost(req.params.id, req.user.id, req.user.role);
    return success(res, null, 'Post deleted');
  } catch (err) {
    return error(res, err.message, 403);
  }
});

const likePost = asyncWrapper(async (req, res) => {
  const result = await postService.likePost(req.params.id, req.user.id);
  return success(res, { liked: result.liked });
});

const repostPost = asyncWrapper(async (req, res) => {
  const result = await postService.repostPost(req.params.id, req.user.id);
  return success(res, { reposted: result.reposted });
});

const bookmarkPost = asyncWrapper(async (req, res) => {
  const result = await postService.bookmarkPost(req.params.id, req.user.id);
  return success(res, { bookmarked: result.bookmarked });
});

const votePoll = asyncWrapper(async (req, res) => {
  const { id: pollId } = req.params;
  const { optionIndex } = req.body;
  if (optionIndex === undefined) return badRequest(res, 'Option index required');

  const poll = await pollRepository.vote(pollId, optionIndex, req.user.id);
  if (!poll) return error(res, 'Poll not found', 404);
  return success(res, { poll });
});

module.exports = {
  getCityFeed,
  getRoomFeed,
  getUserPosts,
  getPost,
  createPost,
  deletePost,
  likePost,
  repostPost,
  bookmarkPost,
  votePoll,
};
