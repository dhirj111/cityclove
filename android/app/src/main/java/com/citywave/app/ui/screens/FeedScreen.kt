package com.citywave.app.ui.screens

import androidx.compose.foundation.*
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.*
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
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import coil.compose.AsyncImage
import com.citywave.app.data.model.Post
import com.citywave.app.ui.theme.*
import com.citywave.app.viewmodel.FeedViewModel
import com.citywave.app.viewmodel.AuthViewModel

@Composable
fun FeedScreen(feedVM: FeedViewModel, authVM: AuthViewModel) {
    val city = authVM.selectedCity ?: return

    LaunchedEffect(city, feedVM.activeTab) { feedVM.loadFeed(city) }

    Column(Modifier.fillMaxSize()) {
        // Tab row
        val tabs = listOf("latest", "trending", "hot")
        ScrollableTabRow(
            selectedTabIndex = tabs.indexOf(feedVM.activeTab).coerceAtLeast(0),
            containerColor = Surface,
            contentColor = Primary,
            edgePadding = 16.dp
        ) {
            tabs.forEach { tab ->
                Tab(
                    selected = feedVM.activeTab == tab,
                    onClick = {
                        feedVM.activeTab = tab
                        feedVM.loadFeed(city)
                    },
                    text = {
                        Text(
                            tab.replaceFirstChar { it.uppercase() },
                            fontWeight = if (feedVM.activeTab == tab) FontWeight.Bold else FontWeight.Normal
                        )
                    }
                )
            }
        }

        when {
            feedVM.isLoading -> LoadingList()
            feedVM.error != null -> ErrorState(feedVM.error!!)
            feedVM.posts.isEmpty() -> EmptyState("No posts yet in $city")
            else -> LazyColumn(Modifier.fillMaxSize()) {
                items(feedVM.posts) { post ->
                    PostCard(post = post, onLike = {
                        feedVM.toggleLike(post.id, post.isLiked == true, city)
                    })
                    HorizontalDivider(color = OutlineVariant.copy(alpha = 0.3f))
                }
            }
        }
    }
}

@Composable
fun PostCard(post: Post, onLike: () -> Unit = {}, onClick: () -> Unit = {}) {
    Surface(
        modifier = Modifier.fillMaxWidth().clickable { onClick() },
        color = SurfaceContainerLowest
    ) {
        Column(Modifier.padding(16.dp)) {
            // Author row
            Row(verticalAlignment = Alignment.CenterVertically) {
                AsyncImage(
                    model = post.author?.avatar ?: "https://api.dicebear.com/7.x/bottts/svg?seed=${post.author?.username}",
                    contentDescription = null,
                    modifier = Modifier.size(40.dp).clip(CircleShape).background(SurfaceContainerHigh)
                )
                Spacer(Modifier.width(10.dp))
                Column(Modifier.weight(1f)) {
                    Text(
                        post.author?.displayName ?: post.author?.username ?: "Anonymous",
                        style = MaterialTheme.typography.labelLarge.copy(fontWeight = FontWeight.Bold, color = OnSurface)
                    )
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        if (post.room != null) {
                            Text(
                                "#${post.room.name}",
                                style = MaterialTheme.typography.labelSmall.copy(color = Primary, fontWeight = FontWeight.Bold)
                            )
                            Text(" · ", style = MaterialTheme.typography.labelSmall.copy(color = Outline))
                        }
                        Text(
                            formatTime(post.createdAt),
                            style = MaterialTheme.typography.labelSmall.copy(color = Outline)
                        )
                    }
                }
            }

            Spacer(Modifier.height(10.dp))

            // Content
            Text(
                post.content,
                style = MaterialTheme.typography.bodyMedium.copy(color = OnSurface),
                maxLines = 6,
                overflow = TextOverflow.Ellipsis
            )

            // Image
            if (post.imageUrl != null) {
                Spacer(Modifier.height(10.dp))
                AsyncImage(
                    model = post.imageUrl,
                    contentDescription = null,
                    modifier = Modifier.fillMaxWidth().height(200.dp).clip(RoundedCornerShape(12.dp))
                )
            }

            Spacer(Modifier.height(12.dp))

            // Action row
            Row(verticalAlignment = Alignment.CenterVertically) {
                IconButton(onClick = onLike, modifier = Modifier.size(36.dp)) {
                    Icon(
                        if (post.isLiked == true) Icons.Filled.Favorite else Icons.Filled.FavoriteBorder,
                        contentDescription = "Like",
                        tint = if (post.isLiked == true) Color(0xFFEF4444) else Outline,
                        modifier = Modifier.size(20.dp)
                    )
                }
                Text(
                    "${post.likeCount ?: 0}",
                    style = MaterialTheme.typography.labelMedium.copy(color = Outline)
                )
                Spacer(Modifier.width(16.dp))
                Icon(Icons.Filled.ChatBubbleOutline, contentDescription = "Comments",
                    tint = Outline, modifier = Modifier.size(20.dp))
                Spacer(Modifier.width(4.dp))
                Text(
                    "${post.commentCount ?: 0}",
                    style = MaterialTheme.typography.labelMedium.copy(color = Outline)
                )
                Spacer(Modifier.weight(1f))
                if (post.isBookmarked == true) {
                    Icon(Icons.Filled.Bookmark, contentDescription = null,
                        tint = Primary, modifier = Modifier.size(20.dp))
                }
            }
        }
    }
}

@Composable
fun LoadingList() {
    LazyColumn(Modifier.fillMaxSize()) {
        items(5) {
            Column(Modifier.padding(16.dp)) {
                Row {
                    Box(Modifier.size(40.dp).clip(CircleShape).background(SurfaceContainerHigh))
                    Spacer(Modifier.width(10.dp))
                    Column {
                        Box(Modifier.height(12.dp).width(120.dp).background(SurfaceContainerHigh).clip(RoundedCornerShape(6.dp)))
                        Spacer(Modifier.height(4.dp))
                        Box(Modifier.height(10.dp).width(80.dp).background(SurfaceContainerHigh).clip(RoundedCornerShape(5.dp)))
                    }
                }
                Spacer(Modifier.height(12.dp))
                Box(Modifier.fillMaxWidth().height(80.dp).background(SurfaceContainerHigh).clip(RoundedCornerShape(8.dp)))
            }
            HorizontalDivider(color = OutlineVariant.copy(alpha = 0.2f))
        }
    }
}

@Composable
fun ErrorState(msg: String) {
    Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            Text("⚠️", fontSize = 40.sp)
            Spacer(Modifier.height(8.dp))
            Text(msg, style = MaterialTheme.typography.bodyMedium.copy(color = Outline))
        }
    }
}

@Composable
fun EmptyState(msg: String) {
    Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            Text("🔕", fontSize = 40.sp)
            Spacer(Modifier.height(8.dp))
            Text(msg, style = MaterialTheme.typography.bodyMedium.copy(color = Outline))
        }
    }
}

fun formatTime(iso: String?): String {
    if (iso == null) return ""
    return try {
        val now = System.currentTimeMillis()
        val then = java.time.Instant.parse(iso).toEpochMilli()
        val diff = now - then
        when {
            diff < 60_000 -> "just now"
            diff < 3_600_000 -> "${diff / 60_000}m ago"
            diff < 86_400_000 -> "${diff / 3_600_000}h ago"
            else -> "${diff / 86_400_000}d ago"
        }
    } catch (_: Exception) { "" }
}
