// ============================================================
// CityClove — User API helpers
// All routes align with backend src/routes/userRoutes.js
// ============================================================

import apiClient from './axios';

/** GET /users/:id/followers  → { users: User[] } */
export const getFollowers = (userId) =>
  apiClient.get(`/users/${userId}/followers`);

/** GET /users/:id/following  → { users: User[] } */
export const getFollowing = (userId) =>
  apiClient.get(`/users/${userId}/following`);

/** POST /users/:id/follow  (requires auth) */
export const followUser = (userId) =>
  apiClient.post(`/users/${userId}/follow`);

/** DELETE /users/:id/follow  (requires auth) */
export const unfollowUser = (userId) =>
  apiClient.delete(`/users/${userId}/follow`);

/** GET /users/:username  → { profile: UserProfile } */
export const getProfile = (username) =>
  apiClient.get(`/users/${username}`);

/** PUT /users/  → { user: UserProfile } */
export const updateProfile = (data) =>
  apiClient.put('/users/', data);
