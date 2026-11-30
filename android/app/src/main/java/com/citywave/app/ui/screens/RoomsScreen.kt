package com.citywave.app.ui.screens

import androidx.compose.foundation.*
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.*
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
import com.citywave.app.data.model.Room
import com.citywave.app.ui.theme.*
import com.citywave.app.viewmodel.RoomsViewModel
import com.citywave.app.viewmodel.AuthViewModel

@Composable
fun RoomsScreen(roomsVM: RoomsViewModel, authVM: AuthViewModel, onRoomClick: (Room) -> Unit) {
    val city = authVM.selectedCity ?: return

    LaunchedEffect(city) { roomsVM.loadRooms(city) }

    var searchQuery by remember { mutableStateOf("") }
    val categories = listOf("All", "News", "Food", "Events", "Students", "Startups", "Design")
    var activeCategory by remember { mutableStateOf("All") }

    val filtered = remember(roomsVM.rooms, searchQuery, activeCategory) {
        roomsVM.rooms.filter { room ->
            val matchSearch = searchQuery.isBlank() ||
                room.name.contains(searchQuery, ignoreCase = true) ||
                room.description?.contains(searchQuery, ignoreCase = true) == true
            val matchCategory = activeCategory == "All" ||
                room.name.contains(activeCategory, ignoreCase = true) ||
                room.slug.contains(activeCategory, ignoreCase = true)
            matchSearch && matchCategory
        }
    }

    val joinedRooms = filtered.filter { it.isJoined == true }
    val discoverRooms = filtered.filter { it.isJoined != true }

    LazyColumn(Modifier.fillMaxSize()) {
        // ── Hero Search Banner ───────────────────────────────
        item {
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(16.dp)
                    .clip(RoundedCornerShape(20.dp))
                    .background(Brush.linearGradient(listOf(Primary, Color(0xFF003585))))
                    .padding(24.dp)
            ) {
                Column {
                    Text(
                        "Find your vibe.",
                        style = MaterialTheme.typography.headlineMedium.copy(
                            color = Color.White, fontWeight = FontWeight.Bold
                        )
                    )
                    Text(
                        "Connect with locals in $city",
                        style = MaterialTheme.typography.bodySmall.copy(color = Color.White.copy(alpha = 0.8f))
                    )
                    Spacer(Modifier.height(16.dp))
                    OutlinedTextField(
                        value = searchQuery,
                        onValueChange = { searchQuery = it },
                        placeholder = { Text("Search rooms…", color = Outline) },
                        leadingIcon = { Icon(Icons.Default.Search, null, tint = Outline) },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(12.dp),
                        colors = OutlinedTextFieldDefaults.colors(
                            focusedContainerColor = Color.White,
                            unfocusedContainerColor = Color.White,
                            focusedTextColor = OnSurface,
                            unfocusedTextColor = OnSurface,
                            focusedBorderColor = Color.Transparent,
                            unfocusedBorderColor = Color.Transparent
                        )
                    )
                }
            }
        }

        // ── Joined Rooms ────────────────────────────────────
        if (joinedRooms.isNotEmpty()) {
            item {
                Column(Modifier.padding(horizontal = 16.dp)) {
                    Text(
                        "Joined Rooms",
                        style = MaterialTheme.typography.headlineSmall.copy(fontWeight = FontWeight.Bold, color = OnSurface)
                    )
                    Spacer(Modifier.height(12.dp))
                }
            }
            items(joinedRooms.chunked(2)) { pair ->
                Row(Modifier.padding(horizontal = 16.dp), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    pair.forEach { room ->
                        RoomBentoCard(
                            room = room,
                            modifier = Modifier.weight(1f),
                            onClick = { onRoomClick(room) },
                            onLeave = { roomsVM.leaveRoom(room.id, city) }
                        )
                    }
                    if (pair.size == 1) Spacer(Modifier.weight(1f))
                }
                Spacer(Modifier.height(12.dp))
            }
        }

        // ── Category Chips ──────────────────────────────────
        item {
            Row(
                modifier = Modifier
                    .horizontalScroll(rememberScrollState())
                    .padding(horizontal = 16.dp, vertical = 8.dp),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                categories.forEach { cat ->
                    FilterChip(
                        selected = activeCategory == cat,
                        onClick = { activeCategory = cat },
                        label = { Text(cat, style = MaterialTheme.typography.labelLarge) },
                        colors = FilterChipDefaults.filterChipColors(
                            selectedContainerColor = Primary,
                            selectedLabelColor = Color.White
                        )
                    )
                }
            }
        }

        // ── Discover Rooms ──────────────────────────────────
        if (discoverRooms.isNotEmpty()) {
            item {
                Text(
                    "Discover Rooms",
                    style = MaterialTheme.typography.headlineSmall.copy(fontWeight = FontWeight.Bold, color = OnSurface),
                    modifier = Modifier.padding(horizontal = 16.dp, vertical = 8.dp)
                )
            }
        }

        if (roomsVM.isLoading) {
            item { 
                Box(Modifier.fillMaxWidth().padding(32.dp), contentAlignment = Alignment.Center) {
                    CircularProgressIndicator(color = Primary)
                }
            }
        } else {
            items(discoverRooms) { room ->
                RoomDiscoverItem(
                    room = room,
                    onClick = { onRoomClick(room) },
                    onJoin = { roomsVM.joinRoom(room.id, city) }
                )
            }
        }

        item { Spacer(Modifier.height(80.dp)) }
    }
}

@Composable
fun RoomBentoCard(room: Room, modifier: Modifier = Modifier, onClick: () -> Unit, onLeave: () -> Unit) {
    Card(
        onClick = onClick,
        modifier = modifier,
        shape = RoundedCornerShape(16.dp),
        colors = CardDefaults.cardColors(containerColor = SurfaceContainerLowest),
        border = BorderStroke(1.dp, OutlineVariant.copy(alpha = 0.3f)),
        elevation = CardDefaults.cardElevation(2.dp)
    ) {
        Column(Modifier.padding(14.dp)) {
            Text(room.icon ?: "🏠", fontSize = 28.sp)
            Spacer(Modifier.height(8.dp))
            Text(
                room.name,
                style = MaterialTheme.typography.labelLarge.copy(fontWeight = FontWeight.Bold, color = OnSurface),
                maxLines = 1, overflow = TextOverflow.Ellipsis
            )
            Text(
                room.description ?: "",
                style = MaterialTheme.typography.labelSmall.copy(color = OnSurfaceVariant),
                maxLines = 2, overflow = TextOverflow.Ellipsis
            )
            Spacer(Modifier.height(8.dp))
            Text(
                "${formatCount(room.memberCount)} members",
                style = MaterialTheme.typography.labelSmall.copy(color = Outline)
            )
        }
    }
}

@Composable
fun RoomDiscoverItem(room: Room, onClick: () -> Unit, onJoin: () -> Unit) {
    Surface(
        modifier = Modifier
            .fillMaxWidth()
            .clickable { onClick() }
            .padding(horizontal = 16.dp, vertical = 6.dp),
        shape = RoundedCornerShape(16.dp),
        color = SurfaceContainerLowest,
        border = BorderStroke(1.dp, OutlineVariant.copy(alpha = 0.2f)),
        tonalElevation = 1.dp
    ) {
        Row(Modifier.padding(14.dp), verticalAlignment = Alignment.CenterVertically) {
            Text(room.icon ?: "🏠", fontSize = 32.sp, modifier = Modifier.size(50.dp).padding(4.dp))
            Spacer(Modifier.width(12.dp))
            Column(Modifier.weight(1f)) {
                Text(
                    room.name,
                    style = MaterialTheme.typography.bodyMedium.copy(fontWeight = FontWeight.SemiBold, color = OnSurface),
                    maxLines = 1, overflow = TextOverflow.Ellipsis
                )
                Text(
                    room.description ?: "",
                    style = MaterialTheme.typography.labelSmall.copy(color = OnSurfaceVariant),
                    maxLines = 1, overflow = TextOverflow.Ellipsis
                )
                Spacer(Modifier.height(4.dp))
                Row {
                    Text(
                        "#${room.slug}",
                        style = MaterialTheme.typography.labelSmall.copy(color = Primary, fontWeight = FontWeight.Bold)
                    )
                    Text(
                        " · ${formatCount(room.memberCount)} members",
                        style = MaterialTheme.typography.labelSmall.copy(color = Outline)
                    )
                }
            }
            Spacer(Modifier.width(8.dp))
            Button(
                onClick = onJoin,
                shape = RoundedCornerShape(10.dp),
                contentPadding = PaddingValues(horizontal = 16.dp, vertical = 8.dp),
                colors = ButtonDefaults.buttonColors(containerColor = Primary)
            ) {
                Text("Join", style = MaterialTheme.typography.labelLarge.copy(color = OnPrimary))
            }
        }
    }
}

fun formatCount(n: Int): String = when {
    n >= 1_000_000 -> "${n / 1_000_000}M"
    n >= 1_000 -> "${"%.1f".format(n / 1_000.0)}k"
    else -> "$n"
}
