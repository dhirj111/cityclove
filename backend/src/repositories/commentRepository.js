const BaseRepository = require('./baseRepository');
const { isUsingMock, getMockStore } = require('../config/db');

class CommentRepository extends BaseRepository {
  constructor() {
    const Comment = isUsingMock() ? null : require('../models/Comment');
    super(Comment, 'comments');
  }

  async findByPost(postId, options = {}) {
    return this.findAll({ post: postId, parentComment: null, isRemoved: false }, {
      sort: { createdAt: 1 },
      ...options,
    });
  }

  async findReplies(commentId) {
    return this.findAll({ parentComment: commentId, isRemoved: false }, {
      sort: { createdAt: 1 },
    });
  }

  async toggleLike(commentId, userId) {
    if (isUsingMock()) {
      const store = getMockStore();
      const comment = store.comments.find(c => c._id === commentId);
      if (!comment) return null;
      const liked = comment.likes.includes(userId);
      if (liked) comment.likes = comment.likes.filter(id => id !== userId);
      else comment.likes.push(userId);
      comment.updatedAt = new Date();
      return { comment, liked: !liked };
    }
    const Comment = require('../models/Comment');
    const comment = await Comment.findById(commentId);
    if (!comment) return null;
    const liked = comment.likes.some(id => String(id) === String(userId));
    if (liked) comment.likes.pull(userId);
    else comment.likes.push(userId);
    await comment.save();
    return { comment: comment.toObject(), liked: !liked };
  }
}

module.exports = new CommentRepository();
