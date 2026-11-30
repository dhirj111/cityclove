package com.citywave.app

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.layout.*
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.navigation.NavDestination.Companion.hierarchy
import androidx.navigation.NavGraph.Companion.findStartDestination
import androidx.navigation.compose.*
import com.citywave.app.data.api.ApiClient
import com.citywave.app.ui.screens.*
import com.citywave.app.ui.theme.CityWaveTheme
import com.citywave.app.viewmodel.*

sealed class Screen(val route: String) {
    object Onboarding : Screen("onboarding")
    object Feed : Screen("feed")
    object Rooms : Screen("rooms")
    object Alerts : Screen("alerts")
    object Profile : Screen("profile/{username}") {
        fun createRoute(username: String) = "profile/$username"
    }
}

data class NavItem(val label: String, val icon: ImageVector, val route: String)

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()

        // Initialize API client with app context
        ApiClient.appContext = applicationContext

        setContent {
            CityWaveTheme {
                CityWaveApp()
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun CityWaveApp() {
    val context = androidx.compose.ui.platform.LocalContext.current
    val authVM = remember { AuthViewModel(context) }
    val feedVM = remember { FeedViewModel() }
    val roomsVM = remember { RoomsViewModel() }
    val notifVM = remember { NotificationsViewModel() }

    val navController = rememberNavController()
    val navBackStackEntry by navController.currentBackStackEntryAsState()
    val currentRoute = navBackStackEntry?.destination?.route

    val bottomNavItems = listOf(
        NavItem("Home", Icons.Default.Home, Screen.Feed.route),
        NavItem("Rooms", Icons.Default.Groups, Screen.Rooms.route),
        NavItem("Alerts", Icons.Default.Notifications, Screen.Alerts.route),
        NavItem("Profile", Icons.Default.Person,
            Screen.Profile.createRoute(authVM.currentUser?.username ?: "me"))
    )

    val showBottomBar = authVM.isAuthenticated && currentRoute != Screen.Onboarding.route

    Scaffold(
        modifier = Modifier.fillMaxSize(),
        topBar = {
            if (showBottomBar) {
                TopAppBar(
                    title = {
                        Text(
                            "CityWave",
                            style = MaterialTheme.typography.headlineMedium.copy(
                                fontWeight = FontWeight.Black,
                                color = MaterialTheme.colorScheme.primary
                            )
                        )
                    },
                    navigationIcon = {
                        Text("📍", style = MaterialTheme.typography.headlineMedium)
                    },
                    actions = {
                        authVM.selectedCity?.let { city ->
                            AssistChip(
                                onClick = {},
                                label = { Text(city, style = MaterialTheme.typography.labelLarge) },
                                leadingIcon = { Text("📍") }
                            )
                        }
                    },
                    colors = TopAppBarDefaults.topAppBarColors(
                        containerColor = MaterialTheme.colorScheme.surface.copy(alpha = 0.95f)
                    )
                )
            }
        },
        bottomBar = {
            if (showBottomBar) {
                NavigationBar(containerColor = MaterialTheme.colorScheme.surface) {
                    val currentDestination = navBackStackEntry?.destination
                    bottomNavItems.forEach { item ->
                        val isSelected = currentDestination?.hierarchy?.any { it.route == item.route } == true ||
                            (item.route.startsWith("profile") && currentRoute?.startsWith("profile") == true)
                        NavigationBarItem(
                            selected = isSelected,
                            onClick = {
                                navController.navigate(item.route) {
                                    popUpTo(navController.graph.findStartDestination().id) { saveState = true }
                                    launchSingleTop = true
                                    restoreState = true
                                }
                            },
                            icon = {
                                Icon(
                                    item.icon,
                                    contentDescription = item.label,
                                )
                            },
                            label = { Text(item.label, style = MaterialTheme.typography.labelSmall) },
                            colors = NavigationBarItemDefaults.colors(
                                selectedIconColor = MaterialTheme.colorScheme.primary,
                                selectedTextColor = MaterialTheme.colorScheme.primary,
                                indicatorColor = MaterialTheme.colorScheme.primaryContainer.copy(alpha = 0.3f)
                            )
                        )
                    }
                }
            }
        }
    ) { innerPadding ->
        NavHost(
            navController = navController,
            startDestination = if (authVM.isAuthenticated) Screen.Feed.route else Screen.Onboarding.route,
            modifier = Modifier.padding(innerPadding)
        ) {
            composable(Screen.Onboarding.route) {
                OnboardingScreen(authVM = authVM) {
                    navController.navigate(Screen.Feed.route) {
                        popUpTo(Screen.Onboarding.route) { inclusive = true }
                    }
                }
            }
            composable(Screen.Feed.route) {
                FeedScreen(feedVM = feedVM, authVM = authVM)
            }
            composable(Screen.Rooms.route) {
                RoomsScreen(
                    roomsVM = roomsVM,
                    authVM = authVM,
                    onRoomClick = { /* TODO: navigate to room detail */ }
                )
            }
            composable(Screen.Alerts.route) {
                NotificationsScreen(vm = notifVM) { username ->
                    navController.navigate(Screen.Profile.createRoute(username))
                }
            }
            composable("profile/{username}") { backStack ->
                val username = backStack.arguments?.getString("username") ?: return@composable
                ProfileScreen(
                    username = username,
                    authVM = authVM,
                    onLogout = {
                        navController.navigate(Screen.Onboarding.route) {
                            popUpTo(0) { inclusive = true }
                        }
                    }
                )
            }
        }
    }
}
