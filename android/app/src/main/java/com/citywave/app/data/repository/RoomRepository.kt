package com.citywave.app.data.repository

import com.citywave.app.data.api.ApiClient
import com.citywave.app.data.model.Room
import com.citywave.app.data.model.DemoData
import kotlinx.coroutines.delay

class RoomRepository {
    private val api = ApiClient.api

    suspend fun getRooms(city: String): Result<List<Room>> {
        if (ApiClient.IS_DEMO_MODE) {
            delay(500)
            return Result.success(DemoData.rooms.toList())
        }
        return try {
            val res = api.getRooms(city)
            if (res.isSuccessful) Result.success(res.body()?.data?.rooms ?: emptyList())
            else Result.failure(Exception("Failed to load rooms"))
        } catch (e: Exception) { Result.failure(e) }
    }

    suspend fun joinRoom(roomId: String): Result<Unit> {
        if (ApiClient.IS_DEMO_MODE) {
            delay(200)
            val index = DemoData.rooms.indexOfFirst { it.id == roomId }
            if (index != -1) {
                DemoData.rooms[index] = DemoData.rooms[index].copy(
                    isJoined = true,
                    memberCount = DemoData.rooms[index].memberCount + 1
                )
            }
            return Result.success(Unit)
        }
        return try {
            val res = api.joinRoom(roomId)
            if (res.isSuccessful) Result.success(Unit)
            else Result.failure(Exception("Failed to join room"))
        } catch (e: Exception) { Result.failure(e) }
    }

    suspend fun leaveRoom(roomId: String): Result<Unit> {
        if (ApiClient.IS_DEMO_MODE) {
            delay(200)
            val index = DemoData.rooms.indexOfFirst { it.id == roomId }
            if (index != -1) {
                DemoData.rooms[index] = DemoData.rooms[index].copy(
                    isJoined = false,
                    memberCount = maxOf(0, DemoData.rooms[index].memberCount - 1)
                )
            }
            return Result.success(Unit)
        }
        return try {
            val res = api.leaveRoom(roomId)
            if (res.isSuccessful) Result.success(Unit)
            else Result.failure(Exception("Failed to leave room"))
        } catch (e: Exception) { Result.failure(e) }
    }
}
