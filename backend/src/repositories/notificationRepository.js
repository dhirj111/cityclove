const BaseRepository = require('./baseRepository');
const { isUsingMock, getMockStore } = require('../config/db');

class NotificationRepository extends BaseRepository {
  constructor() {
    const Notification = isUsingMock() ? null : require('../models/Notification');
    super(Notification, 'notifications');
  }

  async findForUser(userId, options = {}) {
    return this.findAll({ recipient: userId }, {
      sort: { createdAt: -1 },
      ...options,
    });
  }

  async countUnread(userId) {
    return this.count({ recipient: userId, isRead: false });
  }

  async markAllRead(userId) {
    if (isUsingMock()) {
      const store = getMockStore();
      store.notifications.forEach(n => {
        if (n.recipient === userId) n.isRead = true;
      });
      return true;
    }
    await require('../models/Notification').updateMany(
      { recipient: userId, isRead: false },
      { $set: { isRead: true } }
    );
    return true;
  }

  async deleteNotification(notifId, userId) {
    if (isUsingMock()) {
      const store = getMockStore();
      const idx = store.notifications.findIndex(n => n._id === notifId && n.recipient === userId);
      if (idx !== -1) store.notifications.splice(idx, 1);
      return true;
    }
    await require('../models/Notification').deleteOne({ _id: notifId, recipient: userId });
    return true;
  }
}

module.exports = new NotificationRepository();
