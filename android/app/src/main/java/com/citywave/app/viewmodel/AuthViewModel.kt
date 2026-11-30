package com.citywave.app.viewmodel

import android.content.Context
import androidx.compose.runtime.*
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.citywave.app.data.model.User
import com.citywave.app.data.repository.AuthRepository
import kotlinx.coroutines.launch

class AuthViewModel(context: Context) : ViewModel() {

    private val repo = AuthRepository(context)

    var currentUser by mutableStateOf<User?>(null)
    var accessToken by mutableStateOf<String?>(null)
    var isAuthenticated by mutableStateOf(false)
    var selectedCity by mutableStateOf<String?>(null)

    var otpSent by mutableStateOf(false)
    var isLoading by mutableStateOf(false)
    var errorMsg by mutableStateOf<String?>(null)
    var mobile by mutableStateOf("")

    fun sendOtp(mobileNum: String, city: String, onSuccess: () -> Unit) {
        viewModelScope.launch {
            isLoading = true
            errorMsg = null
            mobile = mobileNum
            val result = repo.sendOtp(mobileNum, city)
            isLoading = false
            if (result.isSuccess) {
                otpSent = true
                selectedCity = city
                onSuccess()
            } else {
                errorMsg = result.exceptionOrNull()?.message
            }
        }
    }

    fun verifyOtp(otp: String, username: String? = null, onSuccess: () -> Unit) {
        viewModelScope.launch {
            isLoading = true
            errorMsg = null
            val result = repo.verifyOtp(mobile, otp, username)
            isLoading = false
            if (result.isSuccess) {
                val data = result.getOrNull()
                currentUser = data?.user
                accessToken = data?.accessToken
                isAuthenticated = true
                onSuccess()
            } else {
                errorMsg = result.exceptionOrNull()?.message
            }
        }
    }

    fun logout(onDone: () -> Unit) {
        viewModelScope.launch {
            repo.logout()
            currentUser = null
            accessToken = null
            isAuthenticated = false
            selectedCity = null
            onDone()
        }
    }
}
