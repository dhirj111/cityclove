// ============================================================
// CityClove — Notification Service
// ============================================================

const notificationRepository = require('../repositories/notificationRepository');
const { isUsingMock, getMockStore } = require('../config/db');
const { PAGINATION } = require('../config/constants');

const getNotifications = async (userId, { page = 1, limit = PAGINATION.NOTIFICATION_LIMIT }) => {
  const skip = (page - 1) * limit;
  const notifications = await notificationRepository.findForUser(userId, { skip, limit: parseInt(limit) });
  const total = await notificationRepository.count({ recipient: userId });
  const unreadCount = await notificationRepository.countUnread(userId);

  const enriched = enrichNotifications(notifications);
  return { notifications: enriched, total, unreadCount, page: parseInt(page), limit: parseInt(limit) };
};

const enrichNotifications = (notifications) => {
  const store = isUsingMock() ? getMockStore() : null;
  return notifications.map(n => {
    let sender = null;
    if (store && n.sender) sender = store.users.find(u => u._id === n.sender);
    return {
      ...n,
      sender: sender ? {
        _id: sender._id, username: sender.username,
        displayName: sender.displayName || sender.username,
        avatar: sender.avatar,
      } : null,
    };
  });
};

const markAllRead = async (userId) => {
  return notificationRepository.markAllRead(userId);
};

const deleteNotification = async (notifId, userId) => {
  return notificationRepository.deleteNotification(notifId, userId);
};

const getUnreadCount = async (userId) => {
  return notificationRepository.countUnread(userId);
};

module.exports = { getNotifications, markAllRead, deleteNotification, getUnreadCount, enrichNotifications };
