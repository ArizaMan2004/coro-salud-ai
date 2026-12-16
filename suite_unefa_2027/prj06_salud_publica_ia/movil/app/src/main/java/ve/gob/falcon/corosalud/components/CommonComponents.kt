package ve.gob.falcon.corosalud.components

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Card
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import ve.gob.falcon.corosalud.ui.theme.CoroAmber
import ve.gob.falcon.corosalud.ui.theme.CoroAmberSoft
import ve.gob.falcon.corosalud.ui.theme.CoroBlue
import ve.gob.falcon.corosalud.ui.theme.CoroBlueSoft
import ve.gob.falcon.corosalud.ui.theme.CoroGreen
import ve.gob.falcon.corosalud.ui.theme.CoroGreenSoft
import ve.gob.falcon.corosalud.ui.theme.CoroRed
import ve.gob.falcon.corosalud.ui.theme.CoroRedSoft
import ve.gob.falcon.corosalud.ui.theme.CoroTextMuted

@Composable
fun SectionTitle(title: String, subtitle: String? = null) {
    Column(Modifier.fillMaxWidth()) {
        Text(title, style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
        if (subtitle != null) {
            Text(subtitle, style = MaterialTheme.typography.bodyMedium, color = CoroTextMuted)
        }
    }
}

@Composable
fun EmergencyStrip() {
    Surface(color = CoroRed, contentColor = Color.White, shape = RoundedCornerShape(12.dp)) {
        Column(Modifier.padding(12.dp)) {
            Text("Emergencia: 911 / 171", fontWeight = FontWeight.Bold)
            Text(
                "Hospital Universitario Dr. Alfredo Van Grieken",
                style = MaterialTheme.typography.bodySmall,
            )
        }
    }
}

@Composable
fun StatCard(label: String, value: String, modifier: Modifier = Modifier) {
    Card(modifier) {
        Column(Modifier.padding(16.dp)) {
            Text(label, style = MaterialTheme.typography.labelMedium, color = CoroTextMuted)
            Text(
                value,
                style = MaterialTheme.typography.headlineMedium,
                fontWeight = FontWeight.Bold,
                color = CoroGreen,
            )
        }
    }
}

@Composable
fun ErrorBanner(message: String) {
    Surface(
        color = CoroAmberSoft,
        shape = RoundedCornerShape(12.dp),
        modifier = Modifier.fillMaxWidth(),
    ) {
        Text(
            message,
            Modifier.padding(12.dp),
            color = Color(0xFF92400E),
            style = MaterialTheme.typography.bodySmall,
        )
    }
}

@Composable
fun LoadingRow() {
    Row(
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(8.dp),
    ) {
        CircularProgressIndicator(Modifier.size(18.dp), strokeWidth = 2.dp)
        Text("Cargando…", style = MaterialTheme.typography.bodySmall, color = CoroTextMuted)
    }
}

@Composable
fun StatusBadge(status: String) {
    val (background, foreground, label) = when (status) {
        "available" -> Triple(CoroGreenSoft, CoroGreen, "Disponible")
        "limited" -> Triple(CoroAmberSoft, CoroAmber, "Limitado")
        "unavailable" -> Triple(CoroRedSoft, CoroRed, "No disponible")
        else -> Triple(CoroBlueSoft, CoroBlue, "Sin confirmar")
    }
    Surface(color = background, shape = RoundedCornerShape(50)) {
        Text(
            label,
            Modifier.padding(horizontal = 10.dp, vertical = 4.dp),
            color = foreground,
            style = MaterialTheme.typography.labelSmall,
        )
    }
}

@Composable
fun DisclaimerBox(text: String) {
    Text(text, style = MaterialTheme.typography.bodySmall, color = CoroTextMuted)
}
