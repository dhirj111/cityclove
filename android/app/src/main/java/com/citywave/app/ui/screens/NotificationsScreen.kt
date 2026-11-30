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
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import coil.compose.AsyncImage
import com.citywave.app.data.model.Notification
import com.citywave.app.ui.theme.*
import com.citywave.app.viewmodel.NotificationsViewModel

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun NotificationsScreen(vm: NotificationsViewModel, onProfileClick: (String) -> Unit) {

    LaunchedEffect(Unit) {
        vm.load()
        vm.markAllRead()
    }

    val filterOptions = listOf("All", "Critical", "Social", "Community")
    var activeFilter by remember { mutableStateOf("All") }

    val filtered = remember(vm.notifications, activeFilter) {
        if (activeFilter == "All") vm.notifications
        else vm.notifications.filter { notifLabel(it.type) == activeFilter }
    }

    Column(Modifier.fillMaxSize()) {
        // ── Header ───────────────────────────────────────────
        Column(Modifier.padding(horizontal = 16.dp, vertical = 16.dp)) {
            Text(
                "Live Updates",
                style = MaterialTheme.typography.labelLarge.copy(color = Primary, fontWeight = FontWeight.Bold),
            )
            Row(
                Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    "City Alerts",
                    style = MaterialTheme.typography.headlineMedium.copy(fontWeight = FontWeight.Bold, color = OnSurface)
                )
                TextButton(onClick = { vm.markAllRead() }) {
                    Icon(Icons.Default.DoneAll, null, modifier = Modifier.size(16.dp), tint = Primary)
                    Spacer(Modifier.width(4.dp))
                    Text("Mark all read", color = Primary, style = MaterialTheme.typography.labelLarge)
                }
            }
        }

        // ── Filter chips ─────────────────────────────────────
        Row(
            Modifier
                .horizontalScroll(rememberScrollState())
                .padding(horizontal = 16.dp),
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            filterOptions.forEach { f ->
                FilterChip(
                    selected = activeFilter == f,
                    onClick = { activeFilter = f },
                    label = { Text(f, style = MaterialTheme.typography.labelLarge) },
                    colors = FilterChipDefaults.filterChipColors(
                        selectedContainerColor = Primary,
                        selectedLabelColor = Color.White
                    )
                )
            }
        }

        Spacer(Modifier.height(8.dp))

        // ── List ─────────────────────────────────────────────
        when {
            vm.isLoading -> LoadingList()
            filtered.isEmpty() -> EmptyState("No ${activeFilter.lowercase()} alerts")
            else -> LazyColumn(Modifier.fillMaxSize()) {
                items(filtered) { notif ->
                    NotifCard(notif, onProfileClick)
                    Spacer(Modifier.height(4.dp))
                }
                item { Spacer(Modifier.height(80.dp)) }
            }
        }
    }
}

@Composable
fun NotifCard(notif: Notification, onProfileClick: (String) -> Unit) {
    val (bgColor, borderColor, iconBg, iconTint) = notifStyle(notif.type)

    Card(
        modifier = Modifier
            .fillMaxWidth()
            .padding(horizontal = 16.dp)
            .clickable {
                if (notif.type == "follow" && notif.sender?.username != null) {
                    onProfileClick(notif.sender.username)
                }
            },
        shape = RoundedCornerShape(16.dp),
        colors = CardDefaults.cardColors(containerColor = bgColor),
        border = BorderStroke(
            width = if (borderColor != Color.Transparent) 3.dp else 1.dp,
            color = if (borderColor != Color.Transparent) borderColor else OutlineVariant.copy(alpha = 0.3f)
        ),
        elevation = CardDefaults.cardElevation(if (notif.isRead) 0.dp else 2.dp)
    ) {
        Row(Modifier.padding(16.dp), verticalAlignment = Alignment.Top) {
            // Icon / Avatar
            Box(
                Modifier
                    .size(44.dp)
                    .clip(CircleShape)
                    .background(iconBg),
                contentAlignment = Alignment.Center
            ) {
                if (notif.sender != null && listOf("like","comment","follow","mention").contains(notif.type)) {
                    AsyncImage(
                        model = notif.sender.avatar ?: "https://api.dicebear.com/7.x/bottts/svg?seed=${notif.sender.username}",
                        contentDescription = null,
                        modifier = Modifier.fillMaxSize().clip(CircleShape)
                    )
                } else {
                    Icon(notifIcon(notif.type), null, tint = iconTint, modifier = Modifier.size(22.dp))
                }
            }

            Spacer(Modifier.width(12.dp))

            Column(Modifier.weight(1f)) {
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                    Text(
                        buildString {
                            notif.sender?.let { append("${it.displayName ?: "@${it.username}"} ") }
                            append(notif.message ?: notif.previewText ?: "New notification")
                        },
                        style = MaterialTheme.typography.bodySmall.copy(
                            color = OnSurface,
                            fontWeight = if (!notif.isRead) FontWeight.SemiBold else FontWeight.Normal
                        ),
                        modifier = Modifier.weight(1f)
                    )
                    Spacer(Modifier.width(8.dp))
                    Text(
                        formatTime(notif.createdAt),
                        style = MaterialTheme.typography.labelSmall.copy(color = Outline)
                    )
                }
                if (notif.previewText != null && notif.message != null) {
                    Spacer(Modifier.height(4.dp))
                    Text(
                        notif.previewText,
                        style = MaterialTheme.typography.labelSmall.copy(color = OnSurfaceVariant),
                        maxLines = 2
                    )
                }
                if (!notif.isRead) {
                    Spacer(Modifier.height(4.dp))
                    Box(Modifier.size(6.dp).clip(CircleShape).background(Primary))
                }
            }
        }
    }
}

data class NotifStyle(val bg: Color, val border: Color, val iconBg: Color, val iconTint: Color)

fun notifStyle(type: String): NotifStyle = when (type) {
    "breaking_news" -> NotifStyle(Color(0xFFFFDAD6).copy(alpha = 0.5f), Color(0xFFBA1A1A), Color(0xFFBA1A1A), Color.White)
    "room_activity" -> NotifStyle(TertiaryFixed.copy(alpha = 0.4f), Tertiary, TertiaryContainer, OnTertiary)
    "follow" -> NotifStyle(SurfaceContainerLowest, Color.Transparent, SecondaryContainer.copy(alpha = 0.4f), Secondary)
    "like" -> NotifStyle(SurfaceContainerLowest, Color.Transparent, Color(0xFFFF80AB).copy(alpha = 0.3f), Color(0xFFEF4444))
    "comment" -> NotifStyle(SurfaceContainerLowest, Color.Transparent, PrimaryContainer.copy(alpha = 0.3f), Primary)
    else -> NotifStyle(SurfaceContainerLowest, Color.Transparent, SurfaceContainerHigh, OnSurfaceVariant)
}

fun notifLabel(type: String): String = when (type) {
    "breaking_news" -> "Critical"
    "like", "comment", "follow", "mention" -> "Social"
    "room_activity", "system" -> "Community"
    else -> "Community"
}

fun notifIcon(type: String): androidx.compose.ui.graphics.vector.ImageVector = when (type) {
    "breaking_news" -> Icons.Default.Warning
    "like" -> Icons.Default.Favorite
    "comment" -> Icons.Default.ChatBubble
    "follow" -> Icons.Default.PersonAdd
    "mention" -> Icons.Default.AlternateEmail
    "room_activity" -> Icons.Default.TrendingUp
    else -> Icons.Default.Notifications
}
