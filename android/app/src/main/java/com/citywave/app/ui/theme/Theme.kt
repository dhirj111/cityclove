package com.citywave.app.ui.theme

import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

// ── CityWave Design Tokens (matches tailwind.config.js) ─────────
val Primary        = Color(0xFF0058BE)
val OnPrimary      = Color(0xFFFFFFFF)
val PrimaryContainer = Color(0xFF2170E4)
val OnPrimaryContainer = Color(0xFFFEFCFF)

val Secondary      = Color(0xFF4648D4)
val OnSecondary    = Color(0xFFFFFFFF)
val SecondaryContainer = Color(0xFF6063EE)

val Tertiary       = Color(0xFF924700)
val OnTertiary     = Color(0xFFFFFFFF)
val TertiaryContainer = Color(0xFFB75B00)
val TertiaryFixed  = Color(0xFFFFDCC6)

val Error          = Color(0xFFBA1A1A)
val ErrorContainer = Color(0xFFFFDAD6)
val OnError        = Color(0xFFFFFFFF)
val OnErrorContainer = Color(0xFF93000A)

val Surface        = Color(0xFFF7F9FB)
val SurfaceContainer = Color(0xFFECEEF0)
val SurfaceContainerHigh = Color(0xFFE6E8EA)
val SurfaceContainerLow  = Color(0xFFF2F4F6)
val SurfaceContainerLowest = Color(0xFFFFFFFF)
val SurfaceVariant = Color(0xFFE0E3E5)

val OnSurface      = Color(0xFF191C1E)
val OnSurfaceVariant = Color(0xFF424754)
val Outline        = Color(0xFF727785)
val OutlineVariant = Color(0xFFC2C6D6)

val Background     = Color(0xFFF7F9FB)
val OnBackground   = Color(0xFF191C1E)

// Semantic
val Breaking       = Color(0xFFEF4444)
val Live           = Color(0xFF22C55E)
val AccentBlue     = Color(0xFF4F6EF7)
val AccentPurple   = Color(0xFF8B5CF6)

private val LightColorScheme = lightColorScheme(
    primary = Primary,
    onPrimary = OnPrimary,
    primaryContainer = PrimaryContainer,
    onPrimaryContainer = OnPrimaryContainer,
    secondary = Secondary,
    onSecondary = OnSecondary,
    secondaryContainer = SecondaryContainer,
    tertiary = Tertiary,
    onTertiary = OnTertiary,
    tertiaryContainer = TertiaryContainer,
    error = Error,
    errorContainer = ErrorContainer,
    onError = OnError,
    onErrorContainer = OnErrorContainer,
    surface = Surface,
    onSurface = OnSurface,
    surfaceVariant = SurfaceVariant,
    onSurfaceVariant = OnSurfaceVariant,
    outline = Outline,
    outlineVariant = OutlineVariant,
    background = Background,
    onBackground = OnBackground,
)

@Composable
fun CityWaveTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = LightColorScheme,
        typography = CityWaveTypography,
        content = content
    )
}
