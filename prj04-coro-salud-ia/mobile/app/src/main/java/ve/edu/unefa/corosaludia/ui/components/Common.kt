package ve.edu.unefa.corosaludia.ui.components

import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.net.Uri
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Call
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import ve.edu.unefa.corosaludia.ui.theme.CoroAmber
import ve.edu.unefa.corosaludia.ui.theme.CoroAmberSoft
import ve.edu.unefa.corosaludia.ui.theme.CoroBlue
import ve.edu.unefa.corosaludia.ui.theme.CoroBlueSoft
import ve.edu.unefa.corosaludia.ui.theme.CoroGreen
import ve.edu.unefa.corosaludia.ui.theme.CoroGreenSoft
import ve.edu.unefa.corosaludia.ui.theme.CoroRed
import ve.edu.unefa.corosaludia.ui.theme.CoroRedSoft
import ve.edu.unefa.corosaludia.ui.theme.CoroTextMuted

enum class Tone { GREEN, BLUE, AMBER, RED }

/** Etiqueta de estado con la paleta institucional. */
@Composable
fun StatusChip(text: String, tone: Tone) {
    val (bg, fg) = when (tone) {
        Tone.GREEN -> CoroGreenSoft to CoroGreen
        Tone.BLUE -> CoroBlueSoft to CoroBlue
        Tone.AMBER -> CoroAmberSoft to CoroAmber
        Tone.RED -> CoroRedSoft to CoroRed
    }
    Box(
        Modifier
            .background(bg, RoundedCornerShape(50))
            .padding(horizontal = 10.dp, vertical = 4.dp),
    ) {
        Text(text, color = fg, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
    }
}

/** Tarjeta blanca con esquinas redondeadas. */
@Composable
fun SectionCard(modifier: Modifier = Modifier, highlight: Color? = null, content: @Composable () -> Unit) {
    Card(
        modifier = modifier.fillMaxWidth(),
        shape = RoundedCornerShape(16.dp),
        colors = CardDefaults.cardColors(containerColor = highlight ?: Color.White),
        elevation = CardDefaults.cardElevation(defaultElevation = 1.dp),
    ) {
        Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) { content() }
    }
}

@Composable
fun ScreenTitle(eyebrow: String, title: String, subtitle: String? = null) {
    Column(Modifier.padding(bottom = 4.dp)) {
        Text(eyebrow.uppercase(), color = MaterialTheme.colorScheme.secondary, fontSize = 11.sp, fontWeight = FontWeight.Bold, letterSpacing = 1.5.sp)
        Text(title, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
        if (subtitle != null) Text(subtitle, color = CoroTextMuted, fontSize = 13.sp)
    }
}

@Composable
fun EmptyState(text: String) {
    Text(
        text,
        color = CoroTextMuted,
        fontSize = 14.sp,
        modifier = Modifier
            .fillMaxWidth()
            .padding(vertical = 24.dp),
    )
}

@Composable
fun Disclaimer(text: String) {
    Text(text, color = CoroTextMuted, fontSize = 11.sp, lineHeight = 15.sp)
}

/** Botón rojo para llamar a emergencias (abre el marcador, no llama solo). */
@Composable
fun EmergencyCallButton(context: Context, modifier: Modifier = Modifier) {
    Button(
        onClick = { dial(context, "911") },
        colors = ButtonDefaults.buttonColors(containerColor = CoroRed),
        modifier = modifier,
    ) {
        Icon(Icons.Filled.Call, contentDescription = null)
        Text("  Llamar al 911")
    }
}

@Composable
fun LabeledRow(label: String, value: String) {
    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
        Text(label, color = CoroTextMuted, fontSize = 13.sp)
        Text(value, fontSize = 13.sp, fontWeight = FontWeight.SemiBold)
    }
}

/** Muestra un error en el Snackbar y avisa al ViewModel para limpiarlo. */
@Composable
fun ErrorSnackbar(error: String?, snackbar: SnackbarHostState, onShown: () -> Unit) {
    LaunchedEffect(error) {
        if (error != null) {
            snackbar.showSnackbar(error)
            onShown()
        }
    }
}

fun dial(context: Context, number: String) {
    safeStart(context, Intent(Intent.ACTION_DIAL, Uri.parse("tel:$number")))
}

/** Abre la app de mapas con la ruta al centro. */
fun openMaps(context: Context, lat: Double, lng: Double, label: String) {
    safeStart(context, Intent(Intent.ACTION_VIEW, Uri.parse("geo:$lat,$lng?q=$lat,$lng(${Uri.encode(label)})")))
}

private fun safeStart(context: Context, intent: Intent) {
    try {
        context.startActivity(intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    } catch (_: ActivityNotFoundException) {
        // Sin app compatible: no hacemos nada (el texto ya muestra la información).
    }
}
