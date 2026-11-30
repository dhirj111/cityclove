// ============================================================
// CityClove — User Controller
// ============================================================

const userService = require('../services/userService');
const { success, error, badRequest } = require('../utils/apiResponse');
const asyncWrapper = require('../middleware/asyncWrapper');

const getProfile = asyncWrapper(async (req, res) => {
  const { username } = req.params;
  const requestingUserId = req.user ? req.user.id : null;
  
  try {
    const profile = await userService.getProfile(username, requestingUserId);
    return success(res, { profile });
  } catch (err) {
    return error(res, err.message, 404, 'USER_NOT_FOUND');
  }
});

const updateProfile = asyncWrapper(async (req, res) => {
  try {
    const user = await userService.updateProfile(req.user.id, req.body);
    return success(res, { user }, 'Profile updated successfully');
  } catch (err) {
    return badRequest(res, err.message);
  }
});

const followUser = asyncWrapper(async (req, res) => {
  const { id: targetId } = req.params;
  try {
    await userService.followUser(req.user.id, targetId);
    return success(res, null, 'Followed successfully');
  } catch (err) {
    return badRequest(res, err.message);
  }
});

const unfollowUser = asyncWrapper(async (req, res) => {
  const { id: targetId } = req.params;
  try {
    await userService.unfollowUser(req.user.id, targetId);
    return success(res, null, 'Unfollowed successfully');
  } catch (err) {
    return badRequest(res, err.message);
  }
});

const getFollowers = asyncWrapper(async (req, res) => {
  const users = await userService.getFollowers(req.params.id);
  return success(res, { users });
});

const getFollowing = asyncWrapper(async (req, res) => {
  const users = await userService.getFollowing(req.params.id);
  return success(res, { users });
});

const checkUsername = asyncWrapper(async (req, res) => {
  const { username } = req.query;
  if (!username) return badRequest(res, 'Username is required');
  const available = await userService.checkUsernameAvailable(username);
  return success(res, { available });
});

module.exports = {
  getProfile,
  updateProfile,
  followUser,
  unfollowUser,
  getFollowers,
  getFollowing,
  checkUsername,
};
