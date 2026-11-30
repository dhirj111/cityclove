package com.citywave.app.ui.screens

import androidx.compose.animation.*
import androidx.compose.foundation.*
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.foundation.text.KeyboardOptions
import com.citywave.app.ui.theme.*
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.Icons
import com.citywave.app.viewmodel.AuthViewModel

val CITIES = listOf("Indore", "Bhopal", "Ujjain", "Dewas")
val CITY_EMOJIS = mapOf("Indore" to "🏙️", "Bhopal" to "🏞️", "Ujjain" to "🛕", "Dewas" to "🏭")

@Composable
fun OnboardingScreen(authVM: AuthViewModel, onDone: () -> Unit) {
    var step by remember { mutableStateOf(0) } // 0=city 1=phone 2=otp
    var selectedCity by remember { mutableStateOf("") }
    var phoneNum by remember { mutableStateOf("") }
    var otp by remember { mutableStateOf("") }
    var isNewUser by remember { mutableStateOf(false) }
    var username by remember { mutableStateOf("") }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(
                Brush.verticalGradient(
                    listOf(Primary.copy(alpha = 0.95f), Color(0xFF003585))
                )
            )
    ) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(24.dp)
                .verticalScroll(rememberScrollState()),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Spacer(Modifier.height(60.dp))

            // Logo
            Text("📍", fontSize = 48.sp)
            Spacer(Modifier.height(8.dp))
            Text(
                "CityWave",
                style = MaterialTheme.typography.displayLarge.copy(
                    color = Color.White,
                    fontWeight = FontWeight.Black
                )
            )
            Text(
                "Your city. Your voice.",
                style = MaterialTheme.typography.bodyLarge.copy(color = Color.White.copy(alpha = 0.75f))
            )

            Spacer(Modifier.height(48.dp))

            AnimatedContent(targetState = step, label = "step") { currentStep ->
                when (currentStep) {
                    0 -> CityStep(
                        selectedCity = selectedCity,
                        onSelect = { city ->
                            selectedCity = city
                            step = 1
                        }
                    )
                    1 -> PhoneStep(
                        phone = phoneNum,
                        onPhoneChange = { phoneNum = it },
                        isLoading = authVM.isLoading,
                        error = authVM.errorMsg,
                        onNext = {
                            authVM.sendOtp(phoneNum, selectedCity) { step = 2 }
                        }
                    )
                    2 -> OtpStep(
                        otp = otp,
                        onOtpChange = { otp = it },
                        isNewUser = isNewUser,
                        username = username,
                        onUsernameChange = { username = it },
                        isLoading = authVM.isLoading,
                        error = authVM.errorMsg,
                        onVerify = {
                            authVM.verifyOtp(otp, if (isNewUser) username.ifBlank { null } else null) {
                                onDone()
                            }
                        },
                        onBack = { step = 1 }
                    )
                }
            }
        }
    }
}

@Composable
private fun CityStep(selectedCity: String, onSelect: (String) -> Unit) {
    Column(horizontalAlignment = Alignment.CenterHorizontally) {
        Text(
            "Select your city",
            style = MaterialTheme.typography.headlineMedium.copy(color = Color.White, fontWeight = FontWeight.Bold)
        )
        Text(
            "Connect with your local community",
            style = MaterialTheme.typography.bodyMedium.copy(color = Color.White.copy(alpha = 0.7f))
        )
        Spacer(Modifier.height(32.dp))
        CITIES.forEach { city ->
            val isSelected = selectedCity == city
            Card(
                onClick = { onSelect(city) },
                modifier = Modifier.fillMaxWidth().padding(vertical = 6.dp),
                shape = RoundedCornerShape(16.dp),
                colors = CardDefaults.cardColors(
                    containerColor = if (isSelected) Color.White else Color.White.copy(alpha = 0.15f)
                ),
                border = if (isSelected) BorderStroke(2.dp, Color.White) else null
            ) {
                Row(
                    modifier = Modifier.padding(16.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(CITY_EMOJIS[city] ?: "🏙️", fontSize = 28.sp)
                    Spacer(Modifier.width(12.dp))
                    Column(Modifier.weight(1f)) {
                        Text(
                            city,
                            style = MaterialTheme.typography.headlineSmall.copy(
                                color = if (isSelected) Primary else Color.White,
                                fontWeight = FontWeight.Bold
                            )
                        )
                    }
                    if (isSelected) {
                        Icon(
                            imageVector = Icons.Filled.CheckCircle,
                            contentDescription = null,
                            tint = Primary
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun PhoneStep(
    phone: String, onPhoneChange: (String) -> Unit,
    isLoading: Boolean, error: String?,
    onNext: () -> Unit
) {
    Column(horizontalAlignment = Alignment.CenterHorizontally) {
        Text(
            "Enter your mobile",
            style = MaterialTheme.typography.headlineMedium.copy(color = Color.White, fontWeight = FontWeight.Bold)
        )
        Text(
            "We'll send you a one-time code",
            style = MaterialTheme.typography.bodyMedium.copy(color = Color.White.copy(alpha = 0.7f))
        )
        Spacer(Modifier.height(32.dp))
        OutlinedTextField(
            value = phone,
            onValueChange = onPhoneChange,
            label = { Text("Mobile number", color = Color.White.copy(alpha = 0.7f)) },
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Phone),
            singleLine = true,
            modifier = Modifier.fillMaxWidth(),
            colors = OutlinedTextFieldDefaults.colors(
                focusedTextColor = Color.White,
                unfocusedTextColor = Color.White,
                focusedBorderColor = Color.White,
                unfocusedBorderColor = Color.White.copy(alpha = 0.5f)
            )
        )
        error?.let {
            Spacer(Modifier.height(8.dp))
            Text(it, color = Color(0xFFFFB4AB), style = MaterialTheme.typography.labelMedium)
        }
        Spacer(Modifier.height(24.dp))
        Button(
            onClick = onNext,
            enabled = phone.length >= 10 && !isLoading,
            modifier = Modifier.fillMaxWidth().height(56.dp),
            shape = RoundedCornerShape(16.dp),
            colors = ButtonDefaults.buttonColors(containerColor = Color.White, contentColor = Primary)
        ) {
            if (isLoading) CircularProgressIndicator(Modifier.size(20.dp), color = Primary)
            else Text("Send OTP", fontWeight = FontWeight.Bold, fontSize = 16.sp)
        }
    }
}

@Composable
private fun OtpStep(
    otp: String, onOtpChange: (String) -> Unit,
    isNewUser: Boolean, username: String, onUsernameChange: (String) -> Unit,
    isLoading: Boolean, error: String?,
    onVerify: () -> Unit, onBack: () -> Unit
) {
    Column(horizontalAlignment = Alignment.CenterHorizontally) {
        Text(
            "Enter OTP",
            style = MaterialTheme.typography.headlineMedium.copy(color = Color.White, fontWeight = FontWeight.Bold)
        )
        Text(
            "Check your SMS",
            style = MaterialTheme.typography.bodyMedium.copy(color = Color.White.copy(alpha = 0.7f))
        )
        Spacer(Modifier.height(32.dp))
        OutlinedTextField(
            value = otp,
            onValueChange = onOtpChange,
            label = { Text("6-digit OTP", color = Color.White.copy(alpha = 0.7f)) },
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.NumberPassword),
            singleLine = true,
            modifier = Modifier.fillMaxWidth(),
            colors = OutlinedTextFieldDefaults.colors(
                focusedTextColor = Color.White, unfocusedTextColor = Color.White,
                focusedBorderColor = Color.White, unfocusedBorderColor = Color.White.copy(alpha = 0.5f)
            )
        )
        error?.let {
            Spacer(Modifier.height(8.dp))
            Text(it, color = Color(0xFFFFB4AB), style = MaterialTheme.typography.labelMedium)
        }
        Spacer(Modifier.height(24.dp))
        Button(
            onClick = onVerify,
            enabled = otp.length >= 4 && !isLoading,
            modifier = Modifier.fillMaxWidth().height(56.dp),
            shape = RoundedCornerShape(16.dp),
            colors = ButtonDefaults.buttonColors(containerColor = Color.White, contentColor = Primary)
        ) {
            if (isLoading) CircularProgressIndicator(Modifier.size(20.dp), color = Primary)
            else Text("Verify & Enter", fontWeight = FontWeight.Bold, fontSize = 16.sp)
        }
        Spacer(Modifier.height(12.dp))
        TextButton(onClick = onBack) {
            Text("← Back", color = Color.White.copy(alpha = 0.7f))
        }
    }
}
