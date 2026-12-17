package ve.edu.unefa.corosaludia.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

private val LightColors = lightColorScheme(
    primary = CoroGreen,
    onPrimary = Color.White,
    secondary = CoroTeal,
    onSecondary = Color.White,
    error = CoroRed,
    onError = Color.White,
    background = CoroBackground,
    onBackground = Color(0xFF0F172A),
    surface = Color.White,
    onSurface = Color(0xFF0F172A),
    surfaceVariant = Color(0xFFE2E8F0),
)

@Composable
fun CoroSaludTheme(content: @Composable () -> Unit) {
    MaterialTheme(colorScheme = LightColors, content = content)
}
