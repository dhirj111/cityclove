package com.citywave.app.viewmodel

import androidx.compose.runtime.*
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.citywave.app.data.model.Notification
import com.citywave.app.data.repository.NotificationRepository
import kotlinx.coroutines.launch

class NotificationsViewModel : ViewModel() {
    private val repo = NotificationRepository()

    var notifications by mutableStateOf<List<Notification>>(emptyList())
    var isLoading by mutableStateOf(false)
    var error by mutableStateOf<String?>(null)

    fun load() {
        viewModelScope.launch {
            isLoading = true
            val result = repo.getNotifications()
            isLoading = false
            if (result.isSuccess) notifications = result.getOrDefault(emptyList())
            else error = result.exceptionOrNull()?.message
        }
    }

    fun markAllRead() {
        viewModelScope.launch { repo.markAllRead() }
    }

    init { load() }
}
