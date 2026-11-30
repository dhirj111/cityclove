package com.citywave.app.data.repository

import com.citywave.app.data.api.ApiClient
import com.citywave.app.data.model.User
import com.citywave.app.data.model.DemoData
import kotlinx.coroutines.delay

class UserRepository {
    private val api = ApiClient.api

    suspend fun getProfile(username: String): Result<User> {
        if (ApiClient.IS_DEMO_MODE) {
            delay(500)
            val user = DemoData.users.find { it.username == username }
            return if (user != null) Result.success(user)
            else Result.failure(Exception("User not found"))
        }
        return try {
            val res = api.getProfile(username)
            val user = res.body()?.data?.profile
            if (res.isSuccessful && user != null) Result.success(user)
            else Result.failure(Exception("User not found"))
        } catch (e: Exception) { Result.failure(e) }
    }

    suspend fun followUser(userId: String): Result<Unit> {
        if (ApiClient.IS_DEMO_MODE) {
            delay(200)
            val index = DemoData.users.indexOfFirst { it.id == userId }
            if (index != -1) {
                DemoData.users[index] = DemoData.users[index].copy(
                    isFollowing = true,
                    followers = (DemoData.users[index].followers ?: 0) + 1
                )
            }
            return Result.success(Unit)
        }
        return try {
            val res = api.followUser(userId)
            if (res.isSuccessful) Result.success(Unit) else Result.failure(Exception("Failed"))
        } catch (e: Exception) { Result.failure(e) }
    }

    suspend fun unfollowUser(userId: String): Result<Unit> {
        if (ApiClient.IS_DEMO_MODE) {
            delay(200)
            val index = DemoData.users.indexOfFirst { it.id == userId }
            if (index != -1) {
                DemoData.users[index] = DemoData.users[index].copy(
                    isFollowing = false,
                    followers = maxOf(0, (DemoData.users[index].followers ?: 0) - 1)
                )
            }
            return Result.success(Unit)
        }
        return try {
            val res = api.unfollowUser(userId)
            if (res.isSuccessful) Result.success(Unit) else Result.failure(Exception("Failed"))
        } catch (e: Exception) { Result.failure(e) }
    }

    suspend fun getFollowers(userId: String): Result<List<User>> {
        if (ApiClient.IS_DEMO_MODE) {
            delay(500)
            return Result.success(DemoData.users.filter { it.id != userId }) // dummy followers
        }
        return try {
            val res = api.getFollowers(userId)
            if (res.isSuccessful) Result.success(res.body()?.data?.users ?: emptyList())
            else Result.failure(Exception("Failed"))
        } catch (e: Exception) { Result.failure(e) }
    }

    suspend fun getFollowing(userId: String): Result<List<User>> {
        if (ApiClient.IS_DEMO_MODE) {
            delay(500)
            return Result.success(DemoData.users.filter { it.id != userId && it.isFollowing == true })
        }
        return try {
            val res = api.getFollowing(userId)
            if (res.isSuccessful) Result.success(res.body()?.data?.users ?: emptyList())
            else Result.failure(Exception("Failed"))
        } catch (e: Exception) { Result.failure(e) }
    }
}
