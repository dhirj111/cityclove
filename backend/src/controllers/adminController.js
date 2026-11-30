// ============================================================
// CityClove — Admin & Publisher Controllers
// ============================================================

const reportRepository = require('../repositories/reportRepository');
const postRepository = require('../repositories/postRepository');
const userRepository = require('../repositories/userRepository');
const { success, badRequest } = require('../utils/apiResponse');
const asyncWrapper = require('../middleware/asyncWrapper');
const { isUsingMock, getMockStore } = require('../config/db');

// ── Admin Controller ──────────────────────────────────────────

const getReports = asyncWrapper(async (req, res) => {
  const reports = await reportRepository.findAll({}, { sort: { createdAt: -1 } });
  return success(res, { reports });
});

const resolveReport = asyncWrapper(async (req, res) => {
  const { id } = req.params;
  const { action } = req.body; // 'dismiss' or 'remove_content'

  const report = await reportRepository.findById(id);
  if (!report) return badRequest(res, 'Report not found');

  if (action === 'remove_content') {
    if (report.targetType === 'post') {
      await postRepository.update(report.targetId, { isRemoved: true });
    }
  }

  await reportRepository.updateStatus(id, action === 'dismiss' ? 'dismissed' : 'resolved');
  return success(res, null, 'Report resolved');
});

const getDashboardStats = asyncWrapper(async (req, res) => {
  if (isUsingMock()) {
    const store = getMockStore();
    return success(res, {
      totalUsers: store.users.length,
      totalPosts: store.posts.length,
      totalRooms: store.rooms.length,
      activeUsersToday: Math.floor(store.users.length * 0.4),
    });
  }
  const User = require('../models/User');
  const Post = require('../models/Post');
  const [totalUsers, totalPosts] = await Promise.all([
    User.countDocuments(),
    Post.countDocuments(),
  ]);
  return success(res, { totalUsers, totalPosts });
});

// ── Publisher Controller ──────────────────────────────────────

const publishBreakingNews = asyncWrapper(async (req, res) => {
  const { city, content, link } = req.body;
  const author = req.user.id;

  if (!content) return badRequest(res, 'Content is required');

  const post = await postRepository.create({
    author, city, type: 'text', content: `${content}\n\n${link || ''}`,
    isBreaking: true,
  });

  // Emit breaking news event
  const io = require('../sockets').getIO();
  io.to(`city:${city}`).emit('notification:new', {
    type: 'breaking_news',
    previewText: content,
    post: post._id,
  });

  return success(res, { post }, 'Breaking news published', 201);
});

module.exports = {
  getReports,
  resolveReport,
  getDashboardStats,
  publishBreakingNews,
};
