// ============================================================
// CityClove — Room Service
// ============================================================

const roomRepository = require('../repositories/roomRepository');
const { isUsingMock, getMockStore } = require('../config/db');

const getRooms = async (city, userId) => {
  const rooms = await roomRepository.findByCity(city);
  return rooms.map(room => ({
    ...room,
    isJoined: userId ? (Array.isArray(room.members) && room.members.includes(userId)) : false,
    isHot: (room.todayPostCount || 0) > 20,
  }));
};

const getRoom = async (roomId, userId) => {
  const room = await roomRepository.findById(roomId);
  if (!room) throw new Error('Room not found');
  return {
    ...room,
    isJoined: userId ? (Array.isArray(room.members) && room.members.includes(userId)) : false,
    isHot: (room.todayPostCount || 0) > 20,
  };
};

const joinRoom = async (roomId, userId) => {
  const room = await roomRepository.findById(roomId);
  if (!room) throw new Error('Room not found');
  await roomRepository.addMember(roomId, userId);
  // Also update user's joinedRooms
  if (isUsingMock()) {
    const store = getMockStore();
    const user = store.users.find(u => u._id === userId);
    if (user && !user.joinedRooms.includes(roomId)) {
      user.joinedRooms.push(roomId);
    }
  }
  return true;
};

const leaveRoom = async (roomId, userId) => {
  const room = await roomRepository.findById(roomId);
  if (!room) throw new Error('Room not found');
  await roomRepository.removeMember(roomId, userId);
  if (isUsingMock()) {
    const store = getMockStore();
    const user = store.users.find(u => u._id === userId);
    if (user) user.joinedRooms = user.joinedRooms.filter(r => r !== roomId);
  }
  return true;
};

module.exports = { getRooms, getRoom, joinRoom, leaveRoom };
