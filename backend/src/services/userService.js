// ============================================================
// CityClove — User Service
// ============================================================

const userRepository = require('../repositories/userRepository');
const { isUsingMock, getMockStore } = require('../config/db');
const { sanitizeUser } = require('./authService');

const getProfile = async (username, requestingUserId = null) => {
  const user = await userRepository.findByUsername(username);
  if (!user || !user.isActive) throw new Error('User not found');

  const { followers, following } = await userRepository.getFollowStats(user._id);

  let isFollowing = false;
  if (requestingUserId && requestingUserId !== user._id) {
    if (isUsingMock()) {
      const store = getMockStore();
      isFollowing = store.follows.some(
        f => f.follower === requestingUserId && f.following === user._id
      );
    } else {
      const Follow = require('../models/Follow');
      isFollowing = !!(await Follow.findOne({ follower: requestingUserId, following: user._id }));
    }
  }

  return { ...sanitizeUser(user), followers, following, isFollowing };
};

const updateProfile = async (userId, updates) => {
  const allowed = ['username', 'displayName', 'bio', 'avatar', 'isAnonymous', 'isSeller', 'defaultArea'];
  const filtered = {};
  allowed.forEach(key => {
    if (updates[key] !== undefined) filtered[key] = updates[key];
  });

  if (filtered.username) {
    const existing = await userRepository.findByUsername(filtered.username);
    if (existing && existing._id !== userId) throw new Error('Username already taken');
    filtered.username = filtered.username.toLowerCase();
  }

  if (isUsingMock()) {
    const store = getMockStore();
    const user = store.users.find(u => u._id === userId);
    if (!user) throw new Error('User not found');
    Object.assign(user, filtered, { updatedAt: new Date() });
    return sanitizeUser(user);
  }
  const updated = await userRepository.update(userId, filtered);
  return sanitizeUser(updated);
};

const followUser = async (followerId, targetId) => {
  if (followerId === targetId) throw new Error('Cannot follow yourself');

  if (isUsingMock()) {
    const store = getMockStore();
    const alreadyFollowing = store.follows.some(
      f => f.follower === followerId && f.following === targetId
    );
    if (alreadyFollowing) throw new Error('Already following');

    const { v4: uuidv4 } = require('uuid');
    store.follows.push({
      _id: uuidv4(),
      follower: followerId,
      following: targetId,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    return true;
  }
  const Follow = require('../models/Follow');
  await Follow.create({ follower: followerId, following: targetId });
  return true;
};

const unfollowUser = async (followerId, targetId) => {
  if (isUsingMock()) {
    const store = getMockStore();
    const idx = store.follows.findIndex(
      f => f.follower === followerId && f.following === targetId
    );
    if (idx !== -1) store.follows.splice(idx, 1);
    return true;
  }
  const Follow = require('../models/Follow');
  await Follow.deleteOne({ follower: followerId, following: targetId });
  return true;
};

const getFollowers = async (userId) => {
  if (isUsingMock()) {
    const store = getMockStore();
    const followerIds = store.follows
      .filter(f => f.following === userId)
      .map(f => f.follower);
    return store.users
      .filter(u => followerIds.includes(u._id) && u.isActive)
      .map(sanitizeUser);
  }
  const Follow = require('../models/Follow');
  const follows = await Follow.find({ following: userId }).populate('follower').lean();
  return follows.map(f => sanitizeUser(f.follower));
};

const getFollowing = async (userId) => {
  if (isUsingMock()) {
    const store = getMockStore();
    const followingIds = store.follows
      .filter(f => f.follower === userId)
      .map(f => f.following);
    return store.users
      .filter(u => followingIds.includes(u._id) && u.isActive)
      .map(sanitizeUser);
  }
  const Follow = require('../models/Follow');
  const follows = await Follow.find({ follower: userId }).populate('following').lean();
  return follows.map(f => sanitizeUser(f.following));
};

const checkUsernameAvailable = async (username) => {
  const user = await userRepository.findByUsername(username);
  return !user;
};

module.exports = {
  getProfile,
  updateProfile,
  followUser,
  unfollowUser,
  getFollowers,
  getFollowing,
  checkUsernameAvailable,
};
