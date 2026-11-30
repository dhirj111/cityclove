package com.citywave.app.data.model

import com.google.gson.annotations.SerializedName

// ── Auth ────────────────────────────────────────────────────────
data class OtpRequest(val mobile: String, val city: String)
data class OtpVerifyRequest(val mobile: String, val otp: String, val username: String? = null)
data class AuthResponse(
    @SerializedName("data") val data: AuthData?,
    val message: String?,
    val success: Boolean
)
data class AuthData(
    val accessToken: String?,
    val user: User?
)

// ── User ─────────────────────────────────────────────────────────
data class User(
    @SerializedName("_id") val id: String,
    val username: String,
    val displayName: String?,
    val bio: String?,
    val avatar: String?,
    val city: String,
    val role: String,
    val trustScore: Int,
    val isAnonymous: Boolean,
    val joinedRooms: List<String>?,
    val followers: Int?,
    val following: Int?,
    val isFollowing: Boolean?,
    val createdAt: String?
)

data class ProfileResponse(
    @SerializedName("data") val data: ProfileData?,
    val success: Boolean
)
data class ProfileData(val profile: User?)

data class FollowListResponse(
    @SerializedName("data") val data: UsersData?,
    val success: Boolean
)
data class UsersData(val users: List<User>?)

// ── Room ─────────────────────────────────────────────────────────
data class Room(
    @SerializedName("_id") val id: String,
    val name: String,
    val slug: String,
    val description: String?,
    val icon: String?,
    val city: String,
    val memberCount: Int,
    val postCount: Int,
    val todayPostCount: Int?,
    val isJoined: Boolean?,
    val isHot: Boolean?
)

data class RoomsResponse(
    @SerializedName("data") val data: RoomsData?,
    val success: Boolean
)
data class RoomsData(val rooms: List<Room>?)

// ── Post ─────────────────────────────────────────────────────────
data class Post(
    @SerializedName("_id") val id: String,
    val content: String,
    val type: String?,
    val author: PostAuthor?,
    val room: PostRoom?,
    val likes: List<String>?,
    val likeCount: Int?,
    val commentCount: Int?,
    val isLiked: Boolean?,
    val isBookmarked: Boolean?,
    val isAnonymous: Boolean?,
    val createdAt: String?,
    val imageUrl: String?
)

data class PostAuthor(
    @SerializedName("_id") val id: String,
    val username: String,
    val displayName: String?,
    val avatar: String?,
    val role: String?
)

data class PostRoom(
    @SerializedName("_id") val id: String,
    val name: String,
    val slug: String?
)

data class PostsResponse(
    @SerializedName("data") val data: PostsData?,
    val success: Boolean,
    val pagination: Pagination?
)
data class PostsData(
    val posts: List<Post>?,
    val data: List<Post>?  // some endpoints return .data
)
data class Pagination(val page: Int, val limit: Int, val total: Int, val hasMore: Boolean)

// ── Notification ─────────────────────────────────────────────────
data class Notification(
    @SerializedName("_id") val id: String,
    val type: String,
    val isRead: Boolean,
    val message: String?,
    val previewText: String?,
    val sender: NotificationSender?,
    val post: PostRef?,
    val createdAt: String?
)

data class NotificationSender(
    @SerializedName("_id") val id: String,
    val username: String,
    val displayName: String?,
    val avatar: String?
)

data class PostRef(
    @SerializedName("_id") val id: String
)

data class NotificationsResponse(
    @SerializedName("data") val data: NotificationsData?,
    val success: Boolean,
    val pagination: Pagination?
)
data class NotificationsData(
    val notifications: List<Notification>?,
    val unreadCount: Int?
)

// ── Generic API response ─────────────────────────────────────────
data class GenericResponse(val success: Boolean, val message: String?)
