package com.citywave.app.ui.screens

import androidx.compose.foundation.*
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import coil.compose.AsyncImage
import com.citywave.app.data.model.User
import com.citywave.app.data.repository.UserRepository
import com.citywave.app.ui.theme.*
import com.citywave.app.viewmodel.AuthViewModel
import kotlinx.coroutines.launch

@Composable
fun ProfileScreen(
    username: String,
    authVM: AuthViewModel,
    onLogout: () -> Unit
) {
    val scope = rememberCoroutineScope()
    val repo = remember { UserRepository() }

    var profile by remember { mutableStateOf<User?>(null) }
    var isLoading by remember { mutableStateOf(true) }
    var error by remember { mutableStateOf<String?>(null) }
    var followModal by remember { mutableStateOf<String?>(null) } // "followers" | "following" | null

    val isMe = username == authVM.currentUser?.username

    LaunchedEffect(username) {
        isLoading = true
        val result = repo.getProfile(username)
        isLoading = false
        if (result.isSuccess) profile = result.getOrNull()
        else error = result.exceptionOrNull()?.message
    }

    fun toggleFollow() {
        val p = profile ?: return
        scope.launch {
            if (p.isFollowing == true) repo.unfollowUser(p.id)
            else repo.followUser(p.id)
            val updated = repo.getProfile(username)
            if (updated.isSuccess) profile = updated.getOrNull()
        }
    }

    Box(Modifier.fillMaxSize()) {
        when {
            isLoading -> Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                CircularProgressIndicator(color = Primary)
            }
            error != null -> ErrorState(error!!)
            profile == null -> ErrorState("User not found")
            else -> {
                val p = profile!!
                val cityColor = cityColor(p.city)

                LazyColumn(Modifier.fillMaxSize()) {
                    // ── Cover + Avatar ───────────────────────
                    item {
                        Box {
                            // Cover gradient
                            Box(
                                Modifier
                                    .fillMaxWidth()
                                    .height(160.dp)
                                    .background(Brush.linearGradient(listOf(cityColor.copy(alpha = 0.7f), Background)))
                            )
                            // Avatar
                            Column(Modifier.padding(horizontal = 20.dp)) {
                                Spacer(Modifier.height(110.dp))
                                Row(
                                    Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.Bottom
                                ) {
                                    AsyncImage(
                                        model = p.avatar ?: "https://api.dicebear.com/7.x/bottts/svg?seed=${p.username}",
                                        contentDescription = null,
                                        modifier = Modifier
                                            .size(88.dp)
                                            .clip(CircleShape)
                                            .border(4.dp, Surface, CircleShape)
                                    )
                                    if (isMe) {
                                        OutlinedButton(
                                            onClick = {},
                                            shape = RoundedCornerShape(20.dp),
                                            border = BorderStroke(1.dp, OutlineVariant)
                                        ) { Text("Edit Profile", color = OnSurface) }
                                    } else {
                                        Button(
                                            onClick = { toggleFollow() },
                                            shape = RoundedCornerShape(20.dp),
                                            colors = ButtonDefaults.buttonColors(
                                                containerColor = if (p.isFollowing == true) Color.Transparent else Primary,
                                                contentColor = if (p.isFollowing == true) OnSurface else OnPrimary
                                            ),
                                            border = if (p.isFollowing == true) BorderStroke(1.dp, OutlineVariant) else null
                                        ) {
                                            Text(if (p.isFollowing == true) "Following" else "Follow")
                                        }
                                    }
                                }
                            }
                        }
                    }

                    // ── Profile info ─────────────────────────
                    item {
                        Column(Modifier.padding(horizontal = 20.dp, vertical = 12.dp)) {
                            Text(
                                p.displayName ?: p.username,
                                style = MaterialTheme.typography.headlineSmall.copy(fontWeight = FontWeight.Bold, color = OnSurface)
                            )
                            Text("@${p.username}", style = MaterialTheme.typography.bodySmall.copy(color = Outline))

                            if (!p.bio.isNullOrBlank()) {
                                Spacer(Modifier.height(8.dp))
                                Text(p.bio, style = MaterialTheme.typography.bodyMedium.copy(color = OnSurface))
                            }

                            Spacer(Modifier.height(8.dp))
                            Row(horizontalArrangement = Arrangement.spacedBy(16.dp)) {
                                Text("📍 ${p.city}", style = MaterialTheme.typography.labelMedium.copy(color = Outline))
                                Text("⭐ Trust: ${p.trustScore ?: 50}", style = MaterialTheme.typography.labelMedium.copy(color = Outline))
                            }

                            // Follower/Following counts - clickable
                            Spacer(Modifier.height(12.dp))
                            Row(horizontalArrangement = Arrangement.spacedBy(24.dp)) {
                                Column(
                                    Modifier.clickable { followModal = "following" },
                                    horizontalAlignment = Alignment.CenterHorizontally
                                ) {
                                    Text(
                                        formatCount(p.following ?: 0),
                                        style = MaterialTheme.typography.headlineSmall.copy(fontWeight = FontWeight.Bold, color = OnSurface)
                                    )
                                    Text("Following", style = MaterialTheme.typography.labelMedium.copy(color = Outline))
                                }
                                Column(
                                    Modifier.clickable { followModal = "followers" },
                                    horizontalAlignment = Alignment.CenterHorizontally
                                ) {
                                    Text(
                                        formatCount(p.followers ?: 0),
                                        style = MaterialTheme.typography.headlineSmall.copy(fontWeight = FontWeight.Bold, color = OnSurface)
                                    )
                                    Text("Followers", style = MaterialTheme.typography.labelMedium.copy(color = Outline))
                                }
                            }
                        }
                        HorizontalDivider(color = OutlineVariant.copy(alpha = 0.4f))
                    }

                    // ── Logout if me ─────────────────────────
                    if (isMe) {
                        item {
                            TextButton(
                                onClick = { authVM.logout { onLogout() } },
                                modifier = Modifier.padding(horizontal = 20.dp, vertical = 8.dp)
                            ) {
                                Icon(Icons.Default.Logout, null, tint = Error, modifier = Modifier.size(18.dp))
                                Spacer(Modifier.width(6.dp))
                                Text("Sign Out", color = Error)
                            }
                        }
                    }

                    item { Spacer(Modifier.height(80.dp)) }
                }

                // ── Follow list modal ────────────────────────
                if (followModal != null && profile != null) {
                    FollowListModal(
                        mode = followModal!!,
                        userId = profile!!.id,
                        username = profile!!.username,
                        onDismiss = { followModal = null }
                    )
                }
            }
        }
    }
}

@Composable
fun FollowListModal(mode: String, userId: String, username: String, onDismiss: () -> Unit) {
    val scope = rememberCoroutineScope()
    val repo = remember { UserRepository() }
    var users by remember { mutableStateOf<List<User>>(emptyList()) }
    var isLoading by remember { mutableStateOf(true) }

    LaunchedEffect(mode, userId) {
        isLoading = true
        val result = if (mode == "followers") repo.getFollowers(userId) else repo.getFollowing(userId)
        isLoading = false
        if (result.isSuccess) users = result.getOrDefault(emptyList())
    }

    Dialog(onDismissRequest = onDismiss) {
        Surface(
            shape = RoundedCornerShape(24.dp),
            color = SurfaceContainerLowest,
            modifier = Modifier.fillMaxWidth()
        ) {
            Column(Modifier.padding(20.dp)) {
                Row(
                    Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column {
                        Text(
                            "@$username",
                            style = MaterialTheme.typography.labelMedium.copy(color = Outline)
                        )
                        Text(
                            mode.replaceFirstChar { it.uppercase() },
                            style = MaterialTheme.typography.headlineSmall.copy(fontWeight = FontWeight.Bold, color = OnSurface)
                        )
                    }
                    IconButton(onClick = onDismiss) {
                        Icon(Icons.Default.Close, null, tint = OnSurfaceVariant)
                    }
                }
                Spacer(Modifier.height(12.dp))

                if (isLoading) {
                    Box(Modifier.fillMaxWidth().height(200.dp), contentAlignment = Alignment.Center) {
                        CircularProgressIndicator(color = Primary)
                    }
                } else if (users.isEmpty()) {
                    Box(Modifier.fillMaxWidth().height(120.dp), contentAlignment = Alignment.Center) {
                        Text("No ${mode} yet", color = Outline)
                    }
                } else {
                    LazyColumn(Modifier.fillMaxWidth().heightIn(max = 400.dp)) {
                        items(users) { u ->
                            Row(
                                Modifier.fillMaxWidth().padding(vertical = 8.dp),
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                AsyncImage(
                                    model = u.avatar ?: "https://api.dicebear.com/7.x/bottts/svg?seed=${u.username}",
                                    contentDescription = null,
                                    modifier = Modifier.size(44.dp).clip(CircleShape).background(SurfaceContainerHigh)
                                )
                                Spacer(Modifier.width(10.dp))
                                Column(Modifier.weight(1f)) {
                                    Text(u.displayName ?: u.username,
                                        style = MaterialTheme.typography.labelLarge.copy(fontWeight = FontWeight.Bold, color = OnSurface))
                                    Text("@${u.username}", style = MaterialTheme.typography.labelSmall.copy(color = Outline))
                                    u.city?.let { Text("📍 $it", style = MaterialTheme.typography.labelSmall.copy(color = Outline, fontSize = 10.sp)) }
                                }
                                OutlinedButton(
                                    onClick = {
                                        scope.launch {
                                            if (u.isFollowing == true) repo.unfollowUser(u.id)
                                            else repo.followUser(u.id)
                                        }
                                    },
                                    shape = RoundedCornerShape(20.dp),
                                    border = BorderStroke(1.dp, if (u.isFollowing == true) OutlineVariant else Primary)
                                ) {
                                    Text(if (u.isFollowing == true) "Following" else "Follow",
                                        color = if (u.isFollowing == true) Outline else Primary,
                                        style = MaterialTheme.typography.labelSmall)
                                }
                            }
                            HorizontalDivider(color = OutlineVariant.copy(alpha = 0.2f))
                        }
                    }
                }
            }
        }
    }
}

fun cityColor(city: String?): Color = when (city) {
    "Indore" -> Color(0xFF4F6EF7)
    "Bhopal" -> Color(0xFF8B5CF6)
    "Ujjain" -> Color(0xFFF59E0B)
    "Dewas" -> Color(0xFF22C55E)
    else -> Primary
}
