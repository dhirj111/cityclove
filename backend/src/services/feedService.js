// ============================================================
// CityClove — Feed Service
// ============================================================

const postRepository = require('../repositories/postRepository');
const { PAGINATION } = require('../config/constants');

// Feed scoring algorithm
const computeTrendingScore = (post) => {
  const likes = Array.isArray(post.likes) ? post.likes.length : 0;
  const comments = post.commentCount || 0;
  const reposts = Array.isArray(post.reposts) ? post.reposts.length : 0;
  const hoursOld = (Date.now() - new Date(post.createdAt).getTime()) / (1000 * 60 * 60);
  return (likes * 2 + comments * 3 + reposts * 1.5) / Math.pow(hoursOld + 2, 1.2);
};

const getFeed = async ({ city, tab = 'latest', page = 1, limit = PAGINATION.DEFAULT_LIMIT, userId }) => {
  const skip = (page - 1) * limit;
  let posts = [];

  if (tab === 'latest') {
    posts = await postRepository.findByCity(city, {
      sort: { createdAt: -1 },
      skip,
      limit: parseInt(limit),
    });
  } else if (tab === 'trending') {
    // Get broader set then sort by score
    const allPosts = await postRepository.findByCity(city, {
      sort: { trendingScore: -1 },
      skip,
      limit: parseInt(limit),
    });
    posts = allPosts;
  } else if (tab === 'hot') {
    posts = await postRepository.findHot(city, { skip, limit: parseInt(limit) });
  }

  // Enrich with author data and computed fields
  const enriched = await enrichPosts(posts, userId);
  const total = await postRepository.count({ city, isRemoved: false });

  return { posts: enriched, total, page: parseInt(page), limit: parseInt(limit) };
};

const enrichPosts = async (posts, userId) => {
  const { isUsingMock, getMockStore } = require('../config/db');
  const { ANONYMOUS_NAMES } = require('../config/constants');

  let userMap = new Map();
  let pollMap = new Map();
  let currentUser = null;
  if (isUsingMock()) {
    const store = getMockStore();
    store.users.forEach((u) => userMap.set(String(u._id), u));
    if (userId) currentUser = userMap.get(String(userId)) || null;
    if (store.polls) {
      store.polls.forEach((pl) => pollMap.set(String(pl._id), pl));
    }
  } else {
    const User = require('../models/User');
    const Poll = require('../models/Poll');
    const authorIds = [...new Set(posts.map((p) => p.author).filter(Boolean).map(String))];
    if (userId && !authorIds.includes(String(userId))) authorIds.push(String(userId));
    const users = await User.find({ _id: { $in: authorIds } })
      .select('username displayName avatar city role badges publisherName publisherLogo bookmarks')
      .lean();
    users.forEach((u) => userMap.set(String(u._id), u));
    if (userId) currentUser = userMap.get(String(userId)) || null;

    const pollIds = [...new Set(posts.map((p) => p.poll && (p.poll._id || p.poll)).filter(Boolean).map(String))];
    if (pollIds.length > 0) {
      const polls = await Poll.find({ _id: { $in: pollIds } }).lean();
      polls.forEach((pl) => pollMap.set(String(pl._id), pl));
    }
  }

  return posts.map(post => {
    const author = userMap.get(String(post.author)) || null;

    const likeCount = Array.isArray(post.likes) ? post.likes.length : 0;
    const repostCount = Array.isArray(post.reposts) ? post.reposts.length : 0;
    const isLiked = userId && Array.isArray(post.likes) && post.likes.some((id) => String(id) === String(userId));
    const isReposted = userId && Array.isArray(post.reposts) && post.reposts.some((id) => String(id) === String(userId));
    const isBookmarked =
      currentUser &&
      Array.isArray(currentUser.bookmarks) &&
      currentUser.bookmarks.some((id) => String(id) === String(post._id));

    const score = computeTrendingScore(post);

    let poll = null;
    if (post.poll) {
      if (typeof post.poll === 'object' && Array.isArray(post.poll.options)) {
        poll = post.poll;
      } else {
        const pollId = String(post.poll._id || post.poll);
        poll = pollMap.get(pollId) || null;
      }
    }
    if (poll && Array.isArray(poll.options)) {
      const totalVotes = poll.options.reduce((sum, opt) => sum + (Array.isArray(opt.voters) ? opt.voters.length : (typeof opt.votes === 'number' ? opt.votes : 0)), 0);
      poll = {
        ...poll,
        totalVotes,
        options: poll.options.map(opt => ({
          ...opt,
          votes: Array.isArray(opt.voters) ? opt.voters.length : (typeof opt.votes === 'number' ? opt.votes : 0),
        })),
      };
    }

    return {
      ...post,
      likes: undefined,
      reposts: undefined,
      likeCount,
      repostCount,
      isLiked: !!isLiked,
      isReposted: !!isReposted,
      isBookmarked: !!isBookmarked,
      trendingScore: score,
      isTrending: score > 30,
      poll: poll || null,
      author: post.isAnonymous
        ? {
            _id: post.author,
            username: 'anonymous',
            displayName: ANONYMOUS_NAMES[post.city] || 'Anonymous',
            avatar: `https://api.dicebear.com/7.x/bottts/svg?seed=anon${post.city}`,
            isAnonymous: true,
            city: post.city,
            role: 'user',
          }
        : author
        ? {
            _id: author._id,
            username: author.username,
            displayName: author.displayName || author.username,
            avatar: author.avatar,
            city: author.city,
            role: author.role,
            badges: author.badges,
            publisherName: author.publisherName,
            publisherLogo: author.publisherLogo,
          }
        : null,
    };
  });
};

const getRoomFeed = async ({ roomId, page = 1, limit = PAGINATION.DEFAULT_LIMIT, userId }) => {
  const skip = (page - 1) * limit;
  const posts = await postRepository.findByRoom(roomId, {
    sort: { createdAt: -1 },
    skip,
    limit: parseInt(limit),
  });
  const enriched = await enrichPosts(posts, userId);
  const total = await postRepository.count({ room: roomId, isRemoved: false });
  return { posts: enriched, total, page: parseInt(page), limit: parseInt(limit) };
};

const getUserPosts = async ({ authorId, type, page = 1, limit = PAGINATION.DEFAULT_LIMIT, userId }) => {
  const skip = (page - 1) * limit;
  const filter = { author: authorId, isRemoved: false };
  if (type === 'media') filter.type = 'image';

  const { isUsingMock, getMockStore } = require('../config/db');
  let posts = [];

  if (isUsingMock()) {
    const store = getMockStore();
    let results = store.posts.filter(p => {
      if (p.author !== authorId || p.isRemoved) return false;
      if (type === 'media') return p.type === 'image';
      if (type === 'liked') {
        const reqUser = store.users.find(u => u._id === userId);
        return reqUser && reqUser.bookmarks && Array.isArray(p.likes) && p.likes.includes(userId);
      }
      return true;
    });
    results.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    posts = results.slice(skip, skip + parseInt(limit));
  } else {
    posts = await postRepository.findAll(filter, {
      sort: { createdAt: -1 },
      skip,
      limit: parseInt(limit),
    });
  }

  const enriched = await enrichPosts(posts, userId);
  return { posts: enriched, page: parseInt(page), limit: parseInt(limit) };
};

const getLikedPosts = async ({ userId, page = 1, limit = PAGINATION.DEFAULT_LIMIT }) => {
  const skip = (page - 1) * limit;
  const { isUsingMock, getMockStore } = require('../config/db');

  if (isUsingMock()) {
    const store = getMockStore();
    let posts = store.posts
      .filter(p => !p.isRemoved && Array.isArray(p.likes) && p.likes.includes(userId))
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(skip, skip + parseInt(limit));
    const enriched = await enrichPosts(posts, userId);
    return { posts: enriched, page: parseInt(page), limit: parseInt(limit) };
  }
  return { posts: [], page: parseInt(page), limit: parseInt(limit) };
};

module.exports = { getFeed, enrichPosts, getRoomFeed, getUserPosts, getLikedPosts, computeTrendingScore };
