// ============================================================
// CityClove — Notification Controller
// ============================================================

const notificationService = require('../services/notificationService');
const { success, error, paginate } = require('../utils/apiResponse');
const asyncWrapper = require('../middleware/asyncWrapper');

const getNotifications = asyncWrapper(async (req, res) => {
  const { page = 1, limit = 20 } = req.query;
  const data = await notificationService.getNotifications(req.user.id, { page, limit });
  return success(res, {
    notifications: data.notifications,
    unreadCount: data.unreadCount
  }, 'Notifications fetched', 200, paginate(data.page, data.limit, data.total));
});

const getUnreadCount = asyncWrapper(async (req, res) => {
  const unreadCount = await notificationService.getUnreadCount(req.user.id);
  return success(res, { unreadCount });
});

const markAllRead = asyncWrapper(async (req, res) => {
  await notificationService.markAllRead(req.user.id);
  return success(res, null, 'All notifications marked as read');
});

const deleteNotification = asyncWrapper(async (req, res) => {
  try {
    await notificationService.deleteNotification(req.params.id, req.user.id);
    return success(res, null, 'Notification deleted');
  } catch (err) {
    return error(res, err.message, 403);
  }
});

module.exports = { getNotifications, getUnreadCount, markAllRead, deleteNotification };
