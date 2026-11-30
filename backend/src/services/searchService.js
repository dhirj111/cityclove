// ============================================================
// CityClove — Search Service
// ============================================================

const userRepository = require('../repositories/userRepository');
const postRepository = require('../repositories/postRepository');
const roomRepository = require('../repositories/roomRepository');
const { isUsingMock, getMockStore } = require('../config/db');
const { enrichPosts } = require('./feedService');

const search = async ({ q, type = 'all', city, userId }) => {
  if (!q || q.trim().length < 1) return { users: [], posts: [], rooms: [], hashtags: [] };

  const query = q.trim();
  const results = { users: [], posts: [], rooms: [], hashtags: [] };

  if (type === 'all' || type === 'users') {
    const users = await userRepository.searchUsers(query, city);
    results.users = users.map(u => ({
      _id: u._id, username: u.username, displayName: u.displayName,
      avatar: u.avatar, city: u.city, role: u.role, badges: u.badges, bio: u.bio,
    }));
  }

  if (type === 'all' || type === 'posts') {
    const posts = await postRepository.searchPosts(query, city);
    results.posts = await enrichPosts(posts, userId);
  }

  if (type === 'all' || type === 'rooms') {
    const rooms = await roomRepository.searchRooms(query, city);
    results.rooms = rooms.map(r => ({
      _id: r._id, name: r.name, slug: r.slug, city: r.city,
      description: r.description, icon: r.icon, memberCount: r.memberCount,
      todayPostCount: r.todayPostCount,
    }));
  }

  if (type === 'all' || type === 'hashtags') {
    if (isUsingMock()) {
      const store = getMockStore();
      const re = new RegExp(query, 'i');
      const tagMap = {};
      store.posts.forEach(p => {
        if (!p.isRemoved && p.hashtags) {
          p.hashtags.forEach(tag => {
            if (re.test(tag)) tagMap[tag] = (tagMap[tag] || 0) + 1;
          });
        }
      });
      results.hashtags = Object.entries(tagMap)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10)
        .map(([tag, count]) => ({ tag, count }));
    }
  }

  return results;
};

module.exports = { search };
