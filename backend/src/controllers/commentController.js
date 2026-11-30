// ============================================================
// CityClove — Comment Controller
// ============================================================

const commentService = require('../services/commentService');
const { success, error, badRequest, paginate } = require('../utils/apiResponse');
const asyncWrapper = require('../middleware/asyncWrapper');

const getComments = asyncWrapper(async (req, res) => {
  const { postId } = req.params;
  const { page = 1, limit = 50 } = req.query;
  const userId = req.user ? req.user.id : null;

  const data = await commentService.getComments(postId, { page, limit, userId });
  return success(res, data.comments, 'Comments fetched', 200, paginate(data.page, data.limit, data.total));
});

const createComment = asyncWrapper(async (req, res) => {
  const { postId } = req.params;
  const { content, parentCommentId, isAnonymous } = req.body;
  const author = req.user.id;

  if (!content || content.trim().length === 0) {
    return badRequest(res, 'Comment content is required');
  }

  try {
    const comment = await commentService.createComment({
      postId, author, content, parentCommentId, isAnonymous
    });
    return success(res, { comment }, 'Comment created', 201);
  } catch (err) {
    return badRequest(res, err.message);
  }
});

const likeComment = asyncWrapper(async (req, res) => {
  try {
    const result = await commentService.likeComment(req.params.id, req.user.id);
    return success(res, { liked: result.liked });
  } catch (err) {
    return error(res, err.message, 404);
  }
});

const deleteComment = asyncWrapper(async (req, res) => {
  try {
    await commentService.deleteComment(req.params.id, req.user.id, req.user.role);
    return success(res, null, 'Comment deleted');
  } catch (err) {
    return error(res, err.message, 403);
  }
});

module.exports = { getComments, createComment, likeComment, deleteComment };
