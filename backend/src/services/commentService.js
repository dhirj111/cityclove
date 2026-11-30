// ============================================================
// CityClove — Comment Service
// ============================================================

const commentRepository = require('../repositories/commentRepository');
const postRepository = require('../repositories/postRepository');
const { isUsingMock, getMockStore } = require('../config/db');
const { createNotification } = require('./postService');
const { ANONYMOUS_NAMES, PAGINATION } = require('../config/constants');
const { v4: uuidv4 } = require('uuid');

const enrichComments = async (comments, userId) => {
  if (!comments.length) return [];

  let userMap = new Map();
  if (isUsingMock()) {
    const store = getMockStore();
    store.users.forEach((u) => userMap.set(String(u._id), u));
  } else {
    const User = require('../models/User');
    const authorIds = [...new Set(comments.map((c) => c.author).filter(Boolean).map(String))];
    const users = await User.find({ _id: { $in: authorIds } })
      .select('username displayName avatar city role')
      .lean();
    users.forEach((u) => userMap.set(String(u._id), u));
  }

  return comments.map((c) => {
    const author = userMap.get(String(c.author)) || null;
    const likeCount = Array.isArray(c.likes) ? c.likes.length : 0;
    const isLiked = userId && Array.isArray(c.likes) && c.likes.some((id) => String(id) === String(userId));
    return {
      ...c,
      likes: undefined,
      likeCount,
      isLiked: !!isLiked,
      author: c.isAnonymous
        ? {
            _id: c.author,
            username: 'anonymous',
            displayName: ANONYMOUS_NAMES['Indore'],
            avatar: 'https://api.dicebear.com/7.x/bottts/svg?seed=anon',
            isAnonymous: true,
          }
        : author
        ? {
            _id: author._id,
            username: author.username,
            displayName: author.displayName || author.username,
            avatar: author.avatar,
            city: author.city,
            role: author.role,
          }
        : null,
    };
  });
};

const getComments = async (postId, { page = 1, limit = PAGINATION.COMMENT_LIMIT, userId }) => {
  const skip = (page - 1) * limit;
  const comments = await commentRepository.findByPost(postId, { skip, limit: parseInt(limit) });
  const total = await commentRepository.count({ post: postId, parentComment: null, isRemoved: false });

  const enrichedParents = await enrichComments(comments, userId);

  // Fetch replies for each comment (max depth 2)
  const withReplies = await Promise.all(
    enrichedParents.map(async (comment) => {
      const replies = await commentRepository.findReplies(comment._id);
      const enrichedReplies = await enrichComments(replies, userId);
      return { ...comment, replies: enrichedReplies };
    })
  );

  return { comments: withReplies, total, page: parseInt(page), limit: parseInt(limit) };
};

const createComment = async ({ postId, author, content, isAnonymous, parentCommentId }) => {
  const post = await postRepository.findById(postId);
  if (!post || post.isRemoved) throw new Error('Post not found');

  let depth = 0;
  if (parentCommentId) {
    const parent = await commentRepository.findById(parentCommentId);
    if (!parent) throw new Error('Parent comment not found');
    if (parent.depth >= 1) throw new Error('Maximum reply depth reached');
    depth = parent.depth + 1;
  }

  let createdComment;
  if (isUsingMock()) {
    const commentData = {
      _id: uuidv4(),
      post: postId,
      author,
      isAnonymous: !!isAnonymous,
      content,
      parentComment: parentCommentId || null,
      likes: [],
      depth,
      isRemoved: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    const store = getMockStore();
    store.comments.push(commentData);
    const p = store.posts.find((p) => p._id === postId);
    if (p) p.commentCount++;
    createdComment = commentData;
  } else {
    const created = await commentRepository.create({
      post: postId,
      author,
      isAnonymous: !!isAnonymous,
      content,
      parentComment: parentCommentId || null,
      likes: [],
      depth,
      isRemoved: false,
    });
    await postRepository.incrementCommentCount(postId);
    createdComment = created;
  }

  // Notification to post author
  const postAuthor = typeof post.author === 'object' ? post.author._id || post.author : post.author;
  if (String(postAuthor) !== String(author)) {
    await createNotification({
      recipient: postAuthor,
      sender: author,
      type: 'comment',
      post: postId,
      previewText: content.slice(0, 40),
    });
  }

  const [enriched] = await enrichComments([createdComment], author);
  return {
    ...enriched,
    replies: [],
  };
};

const likeComment = async (commentId, userId) => {
  const result = await commentRepository.toggleLike(commentId, userId);
  if (!result) throw new Error('Comment not found');
  return result;
};

const deleteComment = async (commentId, userId, userRole) => {
  const comment = await commentRepository.findById(commentId);
  if (!comment) throw new Error('Comment not found');
  if (String(comment.author) !== String(userId) && userRole !== 'admin') throw new Error('Unauthorized');
  if (isUsingMock()) {
    const store = getMockStore();
    const c = store.comments.find((c) => c._id === commentId);
    if (c) c.isRemoved = true;
  } else {
    await commentRepository.update(commentId, { isRemoved: true });
  }
  return true;
};

module.exports = { getComments, createComment, likeComment, deleteComment };
