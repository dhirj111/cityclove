package com.citywave.app.data.api

import com.citywave.app.data.model.*
import retrofit2.Response
import retrofit2.http.*

// ============================================================
// CityWave API Interface
// All routes match backend src/routes/*.js exactly
// ============================================================

interface CityWaveApi {

    // ── Auth (/api/auth) ──────────────────────────────────────
    @POST("auth/send-otp")
    suspend fun sendOtp(@Body body: OtpRequest): Response<GenericResponse>

    @POST("auth/verify-otp")
    suspend fun verifyOtp(@Body body: OtpVerifyRequest): Response<AuthResponse>

    @POST("auth/refresh-token")
    suspend fun refreshToken(): Response<AuthResponse>

    @POST("auth/logout")
    suspend fun logout(): Response<GenericResponse>

    // ── Users (/api/users) ───────────────────────────────────
    @GET("users/{username}")
    suspend fun getProfile(@Path("username") username: String): Response<ProfileResponse>

    @PUT("users/")
    suspend fun updateProfile(@Body body: Map<String, String>): Response<ProfileResponse>

    @POST("users/{id}/follow")
    suspend fun followUser(@Path("id") userId: String): Response<GenericResponse>

    @DELETE("users/{id}/follow")
    suspend fun unfollowUser(@Path("id") userId: String): Response<GenericResponse>

    @GET("users/{id}/followers")
    suspend fun getFollowers(@Path("id") userId: String): Response<FollowListResponse>

    @GET("users/{id}/following")
    suspend fun getFollowing(@Path("id") userId: String): Response<FollowListResponse>

    // ── Rooms (/api/rooms) ───────────────────────────────────
    @GET("rooms")
    suspend fun getRooms(@Query("city") city: String): Response<RoomsResponse>

    @GET("rooms/{id}")
    suspend fun getRoom(@Path("id") id: String): Response<RoomsResponse>

    @POST("rooms/{id}/join")
    suspend fun joinRoom(@Path("id") roomId: String): Response<GenericResponse>

    @POST("rooms/{id}/leave")
    suspend fun leaveRoom(@Path("id") roomId: String): Response<GenericResponse>

    // ── Posts (/api/posts) ───────────────────────────────────
    @GET("posts")
    suspend fun getFeed(
        @Query("city") city: String,
        @Query("tab") tab: String = "latest",
        @Query("page") page: Int = 1,
        @Query("limit") limit: Int = 20
    ): Response<PostsResponse>

    @GET("posts/user/{userId}")
    suspend fun getUserPosts(
        @Path("userId") userId: String,
        @Query("type") type: String = "posts"
    ): Response<PostsResponse>

    @POST("posts/{id}/like")
    suspend fun likePost(@Path("id") postId: String): Response<GenericResponse>

    @DELETE("posts/{id}/like")
    suspend fun unlikePost(@Path("id") postId: String): Response<GenericResponse>

    // ── Notifications (/api/notifications) ───────────────────
    @GET("notifications")
    suspend fun getNotifications(
        @Query("page") page: Int = 1,
        @Query("limit") limit: Int = 20
    ): Response<NotificationsResponse>

    @POST("notifications/mark-read")
    suspend fun markAllRead(): Response<GenericResponse>
}
