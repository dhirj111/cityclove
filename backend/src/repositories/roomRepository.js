const BaseRepository = require('./baseRepository');
const { isUsingMock, getMockStore } = require('../config/db');

class RoomRepository extends BaseRepository {
  constructor() {
    const Room = isUsingMock() ? null : require('../models/Room');
    super(Room, 'rooms');
  }

  async findByCity(city) {
    return this.findAll({ city }, { sort: { memberCount: -1 } });
  }

  async addMember(roomId, userId) {
    if (isUsingMock()) {
      const store = getMockStore();
      const room = store.rooms.find(r => r._id === roomId);
      if (!room) return null;
      if (!room.members.includes(userId)) {
        room.members.push(userId);
        room.memberCount = room.members.length;
      }
      return room;
    }
    return require('../models/Room').findByIdAndUpdate(
      roomId,
      { $addToSet: { members: userId }, $inc: { memberCount: 1 } },
      { new: true, lean: true }
    );
  }

  async removeMember(roomId, userId) {
    if (isUsingMock()) {
      const store = getMockStore();
      const room = store.rooms.find(r => r._id === roomId);
      if (!room) return null;
      room.members = room.members.filter(m => m !== userId);
      room.memberCount = room.members.length;
      return room;
    }
    return require('../models/Room').findByIdAndUpdate(
      roomId,
      { $pull: { members: userId }, $inc: { memberCount: -1 } },
      { new: true, lean: true }
    );
  }

  async searchRooms(query, city) {
    if (isUsingMock()) {
      const store = getMockStore();
      const re = new RegExp(query, 'i');
      let results = store.rooms.filter(r =>
        re.test(r.name) || re.test(r.description || '')
      );
      if (city) results = results.filter(r => r.city === city);
      return results.slice(0, 20);
    }
    const Room = require('../models/Room');
    const filter = {
      $or: [
        { name: { $regex: query, $options: 'i' } },
        { description: { $regex: query, $options: 'i' } },
      ],
    };
    if (city) filter.city = city;
    return Room.find(filter).limit(20).lean();
  }
}

module.exports = new RoomRepository();
