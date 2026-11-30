const BaseRepository = require('./baseRepository');
const { isUsingMock, getMockStore } = require('../config/db');

class MessageRepository extends BaseRepository {
  constructor() {
    const Message = isUsingMock() ? null : require('../models/Message');
    super(Message, 'cityMessages');
  }

  // Override findAll for cityMessages (stored as object keyed by city)
  async findByCity(city, limit = 50) {
    if (isUsingMock()) {
      const store = getMockStore();
      const cityMsgs = store.cityMessages[city] || [];
      return cityMsgs.slice(-limit);
    }
    return require('../models/Message')
      .find({ city })
      .sort({ createdAt: -1 })
      .limit(limit)
      .populate('author', 'username displayName avatar isAnonymous city')
      .lean()
      .then(msgs => msgs.reverse());
  }

  async createMessage(data) {
    if (isUsingMock()) {
      const { v4: uuidv4 } = require('uuid');
      const store = getMockStore();
      const msg = {
        _id: uuidv4(),
        ...data,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      if (!store.cityMessages[data.city]) store.cityMessages[data.city] = [];
      store.cityMessages[data.city].push(msg);
      return msg;
    }
    const Message = require('../models/Message');
    const msg = new Message(data);
    await msg.save();
    return msg.toObject();
  }

  // Override base create to use createMessage
  async create(data) {
    return this.createMessage(data);
  }
}

module.exports = new MessageRepository();
