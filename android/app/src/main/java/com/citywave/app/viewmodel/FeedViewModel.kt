package com.citywave.app.viewmodel

import androidx.compose.runtime.*
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.citywave.app.data.model.Post
import com.citywave.app.data.repository.PostRepository
import kotlinx.coroutines.launch

class FeedViewModel : ViewModel() {
    private val repo = PostRepository()

    var posts by mutableStateOf<List<Post>>(emptyList())
    var isLoading by mutableStateOf(false)
    var error by mutableStateOf<String?>(null)
    var activeTab by mutableStateOf("latest")

    fun loadFeed(city: String) {
        viewModelScope.launch {
            isLoading = true
            error = null
            val result = repo.getFeed(city, activeTab)
            isLoading = false
            if (result.isSuccess) posts = result.getOrDefault(emptyList())
            else error = result.exceptionOrNull()?.message
        }
    }

    fun toggleLike(postId: String, isLiked: Boolean, city: String) {
        viewModelScope.launch {
            if (isLiked) repo.unlikePost(postId) else repo.likePost(postId)
            loadFeed(city)
        }
    }
}
