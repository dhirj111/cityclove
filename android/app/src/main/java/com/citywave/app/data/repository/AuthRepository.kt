package com.citywave.app.data.repository

import android.content.Context
import androidx.datastore.preferences.core.edit
import com.citywave.app.data.api.ApiClient
import com.citywave.app.data.api.TOKEN_KEY
import com.citywave.app.data.api.dataStore
import com.citywave.app.data.model.*
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.first

class AuthRepository(private val context: Context) {
    private val api = ApiClient.api

    suspend fun sendOtp(mobile: String, city: String): Result<Unit> {
        if (ApiClient.IS_DEMO_MODE) {
            delay(500)
            return Result.success(Unit)
        }
        return try {
            val res = api.sendOtp(OtpRequest(mobile, city))
            if (res.isSuccessful) Result.success(Unit)
            else Result.failure(Exception(res.errorBody()?.string() ?: "Failed to send OTP"))
        } catch (e: Exception) { Result.failure(e) }
    }

    suspend fun verifyOtp(mobile: String, otp: String, username: String? = null): Result<AuthData> {
        if (ApiClient.IS_DEMO_MODE) {
            delay(500)
            context.dataStore.edit { prefs -> prefs[TOKEN_KEY] = DemoData.demoAuthData.accessToken!! }
            return Result.success(DemoData.demoAuthData)
        }
        return try {
            val res = api.verifyOtp(OtpVerifyRequest(mobile, otp, username))
            val body = res.body()
            if (res.isSuccessful && body?.data != null) {
                body.data.accessToken?.let { token ->
                    context.dataStore.edit { prefs -> prefs[TOKEN_KEY] = token }
                }
                Result.success(body.data)
            } else Result.failure(Exception(body?.message ?: "Verification failed"))
        } catch (e: Exception) { Result.failure(e) }
    }

    suspend fun logout() {
        if (!ApiClient.IS_DEMO_MODE) {
            try { api.logout() } catch (_: Exception) {}
        }
        context.dataStore.edit { prefs -> prefs.remove(TOKEN_KEY) }
    }

    suspend fun getSavedToken(): String? {
        if (ApiClient.IS_DEMO_MODE) {
            return DemoData.demoAuthData.accessToken
        }
        return try {
            context.dataStore.data.first()[TOKEN_KEY]
        } catch (_: Exception) { null }
    }
}
