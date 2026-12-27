package com.example.datatracker.ui.theme

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

private val SlateTeal = Color(0xFF0F5C6E)
private val SlateTealLight = Color(0xFF69B5C7)
private val SlateTealTint = Color(0xFFEAF3F5)
private val DestructiveRed = Color(0xFFB42318)
private val DestructiveRedDark = Color(0xFFF97066)

private val LightColorScheme = lightColorScheme(
    primary = SlateTeal,
    onPrimary = Color.White,
    primaryContainer = SlateTealTint,
    onPrimaryContainer = Color(0xFF083540),
    background = Color(0xFFF7F8FA),
    onBackground = Color(0xFF111827),
    surface = Color.White,
    onSurface = Color(0xFF111827),
    surfaceVariant = Color(0xFFF1F3F6),
    onSurfaceVariant = Color(0xFF5C6470),
    outline = Color(0xFFE5E7EB),
    outlineVariant = Color(0xFFE5E7EB),
    error = DestructiveRed,
    onError = Color.White
)

private val DarkColorScheme = darkColorScheme(
    primary = SlateTealLight,
    onPrimary = Color(0xFF05242B),
    primaryContainer = Color(0xFF133B45),
    onPrimaryContainer = Color(0xFFD5EFF5),
    background = Color(0xFF0F1115),
    onBackground = Color(0xFFF3F4F6),
    surface = Color(0xFF171A21),
    onSurface = Color(0xFFF3F4F6),
    surfaceVariant = Color(0xFF21252F),
    onSurfaceVariant = Color(0xFF9CA3AF),
    outline = Color(0xFF2C313D),
    outlineVariant = Color(0xFF232732),
    error = DestructiveRedDark,
    onError = Color(0xFF3A0A06)
)

@Composable
fun DataTrackerTheme(
    darkTheme: Boolean = isSystemInDarkTheme(),
    content: @Composable () -> Unit
) {
    MaterialTheme(
        colorScheme = if (darkTheme) DarkColorScheme else LightColorScheme,
        typography = DataTrackerTypography,
        content = content
    )
}
