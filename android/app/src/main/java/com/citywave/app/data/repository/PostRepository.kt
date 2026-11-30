package com.citywave.app.data.repository

import com.citywave.app.data.api.ApiClient
import com.citywave.app.data.model.Post
import com.citywave.app.data.model.DemoData
import kotlinx.coroutines.delay

class PostRepository {
    private val api = ApiClient.api

    suspend fun getFeed(city: String, tab: String = "latest", page: Int = 1): Result<List<Post>> {
        if (ApiClient.IS_DEMO_MODE) {
            delay(500)
            return Result.success(DemoData.posts.toList())
        }
        return try {
            val res = api.getFeed(city, tab, page)
            if (res.isSuccessful) {
                val posts = res.body()?.data?.posts ?: res.body()?.data?.data ?: emptyList()
                Result.success(posts)
            } else Result.failure(Exception("Failed to load feed"))
        } catch (e: Exception) { Result.failure(e) }
    }

    suspend fun getUserPosts(userId: String): Result<List<Post>> {
        if (ApiClient.IS_DEMO_MODE) {
            delay(500)
            return Result.success(DemoData.posts.filter { it.author?.id == userId })
        }
        return try {
            val res = api.getUserPosts(userId)
            if (res.isSuccessful) {
                val posts = res.body()?.data?.posts ?: res.body()?.data?.data ?: emptyList()
                Result.success(posts)
            } else Result.failure(Exception("Failed to load posts"))
        } catch (e: Exception) { Result.failure(e) }
    }

    suspend fun likePost(postId: String): Result<Unit> {
        if (ApiClient.IS_DEMO_MODE) {
            delay(200)
            val index = DemoData.posts.indexOfFirst { it.id == postId }
            if (index != -1) {
                val post = DemoData.posts[index]
                DemoData.posts[index] = post.copy(
                    isLiked = true, 
                    likeCount = (post.likeCount ?: 0) + 1
                )
            }
            return Result.success(Unit)
        }
        return try {
            val res = api.likePost(postId)
            if (res.isSuccessful) Result.success(Unit) else Result.failure(Exception("Failed"))
        } catch (e: Exception) { Result.failure(e) }
    }

    suspend fun unlikePost(postId: String): Result<Unit> {
        if (ApiClient.IS_DEMO_MODE) {
            delay(200)
            val index = DemoData.posts.indexOfFirst { it.id == postId }
            if (index != -1) {
                val post = DemoData.posts[index]
                DemoData.posts[index] = post.copy(
                    isLiked = false, 
                    likeCount = maxOf(0, (post.likeCount ?: 0) - 1)
                )
            }
            return Result.success(Unit)
        }
        return try {
            val res = api.unlikePost(postId)
            if (res.isSuccessful) Result.success(Unit) else Result.failure(Exception("Failed"))
        } catch (e: Exception) { Result.failure(e) }
    }
}
