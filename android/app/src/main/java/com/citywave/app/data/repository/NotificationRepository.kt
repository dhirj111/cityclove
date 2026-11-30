package com.citywave.app.data.repository

import com.citywave.app.data.api.ApiClient
import com.citywave.app.data.model.Notification
import com.citywave.app.data.model.DemoData
import kotlinx.coroutines.delay

class NotificationRepository {
    private val api = ApiClient.api

    suspend fun getNotifications(page: Int = 1): Result<List<Notification>> {
        if (ApiClient.IS_DEMO_MODE) {
            delay(500)
            return Result.success(DemoData.notifications.toList())
        }
        return try {
            val res = api.getNotifications(page)
            if (res.isSuccessful) Result.success(res.body()?.data?.notifications ?: emptyList())
            else Result.failure(Exception("Failed to load notifications"))
        } catch (e: Exception) { Result.failure(e) }
    }

    suspend fun markAllRead(): Result<Unit> {
        if (ApiClient.IS_DEMO_MODE) {
            delay(200)
            for (i in DemoData.notifications.indices) {
                DemoData.notifications[i] = DemoData.notifications[i].copy(isRead = true)
            }
            return Result.success(Unit)
        }
        return try {
            val res = api.markAllRead()
            if (res.isSuccessful) Result.success(Unit) else Result.failure(Exception("Failed"))
        } catch (e: Exception) { Result.failure(e) }
    }
}
