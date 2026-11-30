// ============================================================
// CityClove — Post Service
// ============================================================

const postRepository = require('../repositories/postRepository');
const roomRepository = require('../repositories/roomRepository');
const userRepository = require('../repositories/userRepository');
const notificationRepository = require('../repositories/notificationRepository');
const { isUsingMock, getMockStore } = require('../config/db');
const { enrichPosts } = require('./feedService');
const { v4: uuidv4 } = require('uuid');

const getPost = async (postId, userId) => {
  const post = await postRepository.findById(postId);
  if (!post || post.isRemoved) throw new Error('Post not found');
  const [enriched] = await enrichPosts([post], userId);
  return enriched;
};

const createPost = async ({ author, city, room, type, content, images, hashtags, mentions, poll, isAnonymous }) => {
  // Extract hashtags from content if not provided
  const extractedTags = content ? (content.match(/#(\w+)/g) || []).map(t => t.slice(1)) : [];
  const allTags = [...new Set([...(hashtags || []), ...extractedTags])];

  let pollDoc = null;
  if (type === 'poll' && poll) {
    const expiresAt = new Date(Date.now() + (poll.duration || 24 * 60 * 60 * 1000));
    if (isUsingMock()) {
      pollDoc = {
        _id: uuidv4(),
        question: poll.question,
        options: poll.options.map(opt => ({ text: typeof opt === 'string' ? opt : opt.text, voters: [] })),
        duration: poll.duration,
        expiresAt,
      };
      const store = getMockStore();
      if (!store.polls) store.polls = [];
      store.polls.push(pollDoc);
    } else {
      const Poll = require('../models/Poll');
      pollDoc = await Poll.create({
        question: poll.question,
        options: poll.options.map(opt => ({ text: typeof opt === 'string' ? opt : opt.text, voters: [] })),
        duration: poll.duration || 86400000,
        expiresAt,
      });
    }
  }

  const postData = {
    _id: uuidv4(),
    author,
    isAnonymous: !!isAnonymous,
    city,
    room: room || null,
    type: type || 'text',
    content: content || '',
    images: images || [],
    hashtags: allTags,
    mentions: mentions || [],
    poll: pollDoc ? pollDoc._id : null,
    likes: [],
    reposts: [],
    commentCount: 0,
    trendingScore: 0,
    isFeatured: false,
    isBreaking: false,
    pinnedToRoom: null,
    isRemoved: false,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  if (isUsingMock()) {
    const store = getMockStore();
    // Embed poll object for easy access
    if (pollDoc) postData.poll = pollDoc;
    store.posts.unshift(postData);
    const [enriched] = await enrichPosts([postData], author);
    return enriched;
  }

  const { _id: _ignoreId, ...mongoPostData } = postData;
  const created = await postRepository.create(mongoPostData);
  const [enriched] = await enrichPosts([created], author);
  return enriched;
};

const deletePost = async (postId, userId, userRole) => {
  const post = await postRepository.findById(postId);
  if (!post) throw new Error('Post not found');
  if (String(post.author) !== String(userId) && userRole !== 'admin') throw new Error('Unauthorized');
  await postRepository.update(postId, { isRemoved: true });
  return true;
};

const likePost = async (postId, userId) => {
  const result = await postRepository.toggleLike(postId, userId);
  if (!result) throw new Error('Post not found');

  // Create notification if liked (not unliked)
  if (result.liked) {
    const post = result.post;
    const authorId = typeof post.author === 'object' ? post.author._id || post.author : post.author;
    if (authorId !== userId) {
      await createNotification({
        recipient: authorId,
        sender: userId,
        type: 'like',
        post: postId,
        previewText: (post.content || '').slice(0, 40),
      });
    }
  }

  return result;
};

const repostPost = async (postId, userId) => {
  const result = await postRepository.toggleRepost(postId, userId);
  if (!result) throw new Error('Post not found');
  return result;
};

const bookmarkPost = async (postId, userId) => {
  if (isUsingMock()) {
    const store = getMockStore();
    const user = store.users.find(u => u._id === userId);
    if (!user) throw new Error('User not found');
    const alreadyBookmarked = user.bookmarks.includes(postId);
    if (alreadyBookmarked) {
      user.bookmarks = user.bookmarks.filter(b => b !== postId);
      return { bookmarked: false };
    } else {
      user.bookmarks.push(postId);
      return { bookmarked: true };
    }
  }
  const user = await userRepository.findById(userId);
  if (user.bookmarks.includes(postId)) {
    await userRepository.removeBookmark(userId, postId);
    return { bookmarked: false };
  }
  await userRepository.addBookmark(userId, postId);
  return { bookmarked: true };
};

const createNotification = async ({ recipient, sender, type, post, room, previewText }) => {
  if (!recipient || recipient === sender) return;
  try {
    const notif = {
      _id: uuidv4(),
      recipient,
      sender,
      type,
      post: post || null,
      room: room || null,
      previewText: previewText || '',
      isRead: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    if (isUsingMock()) {
      const store = getMockStore();
      store.notifications.unshift(notif);
    } else {
      const { _id: _ignoreId, ...mongoNotif } = notif;
      await notificationRepository.create(mongoNotif);
    }
    return notif;
  } catch { /* non-critical */ }
};

module.exports = { getPost, createPost, deletePost, likePost, repostPost, bookmarkPost, createNotification };
