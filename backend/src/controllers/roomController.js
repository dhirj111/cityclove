// ============================================================
// CityClove — Room Controller
// ============================================================

const roomService = require('../services/roomService');
const { success, error, badRequest } = require('../utils/apiResponse');
const asyncWrapper = require('../middleware/asyncWrapper');

const getRooms = asyncWrapper(async (req, res) => {
  const city = req.query.city || req.user?.city;
  const userId = req.user ? req.user.id : null;

  if (!city) return badRequest(res, 'City is required');

  const rooms = await roomService.getRooms(city, userId);
  return success(res, { rooms });
});

const getRoom = asyncWrapper(async (req, res) => {
  const userId = req.user ? req.user.id : null;
  try {
    const room = await roomService.getRoom(req.params.id, userId);
    return success(res, { room });
  } catch (err) {
    return error(res, err.message, 404);
  }
});

const joinRoom = asyncWrapper(async (req, res) => {
  try {
    await roomService.joinRoom(req.params.id, req.user.id);
    return success(res, null, 'Joined room successfully');
  } catch (err) {
    return badRequest(res, err.message);
  }
});

const leaveRoom = asyncWrapper(async (req, res) => {
  try {
    await roomService.leaveRoom(req.params.id, req.user.id);
    return success(res, null, 'Left room successfully');
  } catch (err) {
    return badRequest(res, err.message);
  }
});

module.exports = { getRooms, getRoom, joinRoom, leaveRoom };
