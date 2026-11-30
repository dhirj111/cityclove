package com.citywave.app.viewmodel

import androidx.compose.runtime.*
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.citywave.app.data.model.Room
import com.citywave.app.data.repository.RoomRepository
import kotlinx.coroutines.launch

class RoomsViewModel : ViewModel() {
    private val repo = RoomRepository()

    var rooms by mutableStateOf<List<Room>>(emptyList())
    var isLoading by mutableStateOf(false)
    var error by mutableStateOf<String?>(null)

    fun loadRooms(city: String) {
        viewModelScope.launch {
            isLoading = true
            error = null
            val result = repo.getRooms(city)
            isLoading = false
            if (result.isSuccess) rooms = result.getOrDefault(emptyList())
            else error = result.exceptionOrNull()?.message
        }
    }

    fun joinRoom(roomId: String, city: String) {
        viewModelScope.launch {
            repo.joinRoom(roomId)
            loadRooms(city)
        }
    }

    fun leaveRoom(roomId: String, city: String) {
        viewModelScope.launch {
            repo.leaveRoom(roomId)
            loadRooms(city)
        }
    }
}
