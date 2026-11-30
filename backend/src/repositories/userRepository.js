// ============================================================
// CityClove — User Repository
// ============================================================

const BaseRepository = require('./baseRepository');
const { isUsingMock, getMockStore } = require('../config/db');

class UserRepository extends BaseRepository {
  constructor() {
    const User = isUsingMock() ? null : require('../models/User');
    super(User, 'users');
  }

  async findByMobile(mobile) {
    // In mock mode, we need bcrypt comparison done at service layer
    // Return all users so service can compare hashes
    if (isUsingMock()) {
      return getMockStore().users;
    }
    // In real mode, we can't do direct mobile match either (hashed)
    // This is handled by fetching all and comparing in authService
    return [];
  }

  async findByUsername(username) {
    return this.findOne({ username: username.toLowerCase() });
  }

  async findByCity(city, options = {}) {
    return this.findAll({ city }, options);
  }

  async updateRefreshToken(userId, token) {
    return this.update(userId, { refreshToken: token });
  }

  async updateOTP(userId, otpHash, otpExpiry) {
    return this.update(userId, { otpHash, otpExpiry });
  }

  async addBookmark(userId, postId) {
    return this.pushToArray(userId, 'bookmarks', postId);
  }

  async removeBookmark(userId, postId) {
    return this.pullFromArray(userId, 'bookmarks', postId);
  }

  async joinRoom(userId, roomId) {
    return this.pushToArray(userId, 'joinedRooms', roomId);
  }

  async leaveRoom(userId, roomId) {
    return this.pullFromArray(userId, 'joinedRooms', roomId);
  }

  async searchUsers(query, city) {
    if (isUsingMock()) {
      const store = getMockStore();
      const re = new RegExp(query, 'i');
      let results = store.users.filter(u =>
        (re.test(u.username) || re.test(u.displayName || '')) && u.isActive
      );
      if (city) results = results.filter(u => u.city === city);
      return results.slice(0, 20);
    }
    const User = require('../models/User');
    const filter = {
      $or: [
        { username: { $regex: query, $options: 'i' } },
        { displayName: { $regex: query, $options: 'i' } },
      ],
      isActive: true,
    };
    if (city) filter.city = city;
    return User.find(filter).limit(20).lean();
  }

  // Get follower/following counts for a user
  async getFollowStats(userId) {
    const { isUsingMock, getMockStore } = require('../config/db');
    if (isUsingMock()) {
      const store = getMockStore();
      const followers = store.follows.filter(f => f.following === userId).length;
      const following = store.follows.filter(f => f.follower === userId).length;
      return { followers, following };
    }
    const Follow = require('../models/Follow');
    const [followers, following] = await Promise.all([
      Follow.countDocuments({ following: userId }),
      Follow.countDocuments({ follower: userId }),
    ]);
    return { followers, following };
  }
}

module.exports = new UserRepository();
