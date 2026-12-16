package ve.gob.falcon.corosalud.screens

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import ve.gob.falcon.corosalud.components.DisclaimerBox
import ve.gob.falcon.corosalud.components.ErrorBanner
import ve.gob.falcon.corosalud.components.SectionTitle
import ve.gob.falcon.corosalud.ui.theme.CoroRed
import ve.gob.falcon.corosalud.ui.theme.CoroRedSoft
import ve.gob.falcon.corosalud.ui.theme.CoroTeal
import ve.gob.falcon.corosalud.ui.theme.CoroTextMuted
import ve.gob.falcon.corosalud.viewmodels.OrientationViewModel

private val suggestions = listOf(
    "¿Cómo evito los criaderos de mosquitos?",
    "¿Cómo preparar agua segura en casa?",
    "¿Qué señales de alarma hay en el embarazo?",
    "¿Cómo prevenir la diarrea en niños?",
)

@Composable
fun OrientationScreen(viewModel: OrientationViewModel = viewModel()) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    var question by remember { mutableStateOf("") }

    Column(
        Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        SectionTitle("Orientador preventivo", "Describe una consulta general sin datos personales")

        OutlinedTextField(
            value = question,
            onValueChange = { if (it.length <= 1200) question = it },
            label = { Text("Tu consulta") },
            minLines = 3,
            modifier = Modifier.fillMaxWidth(),
            supportingText = { Text("${question.length} / 1200") },
        )

        Button(
            onClick = { viewModel.ask(question) },
            enabled = question.isNotBlank() && !state.loading,
            modifier = Modifier.fillMaxWidth(),
        ) {
            Text(if (state.loading) "Consultando…" else "Consultar orientación")
        }

        suggestions.forEach { suggestion ->
            TextButton(onClick = {
                question = suggestion
                viewModel.ask(suggestion)
            }) {
                Text(suggestion, style = MaterialTheme.typography.bodySmall)
            }
        }

        state.error?.let { ErrorBanner(it) }

        state.result?.let { result ->
            Card(
                colors = CardDefaults.cardColors(
                    containerColor = if (result.emergency) CoroRedSoft else MaterialTheme.colorScheme.surface,
                ),
                modifier = Modifier.fillMaxWidth(),
            ) {
                Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text(
                        when {
                            result.emergency -> "Atención de emergencia inmediata"
                            result.blocked == true -> "Consulta no disponible"
                            else -> "Orientación preventiva"
                        },
                        fontWeight = FontWeight.Bold,
                    )
                    Text(result.response, style = MaterialTheme.typography.bodyMedium)
                    result.facilityPriority?.let {
                        Text(
                            "Derivación prioritaria: $it · Emergencias 911 / 171",
                            style = MaterialTheme.typography.bodySmall,
                        )
                    }
                    result.sources?.forEach { source ->
                        Text(source.title, style = MaterialTheme.typography.bodySmall, color = CoroTeal)
                    }
                    Text(result.disclaimer, style = MaterialTheme.typography.bodySmall, color = CoroTextMuted)
                }
            }
        }

        state.safety?.let { info ->
            Card(Modifier.fillMaxWidth()) {
                Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Text("Reglas de seguridad", style = MaterialTheme.typography.titleMedium)
                    info.rules.forEach { rule ->
                        Text("✓ $rule", style = MaterialTheme.typography.bodySmall)
                    }
                    Text(
                        "Emergencias: ${info.emergencyContacts} · ${info.referralHospital}",
                        style = MaterialTheme.typography.bodySmall,
                        color = CoroRed,
                    )
                }
            }
        }

        DisclaimerBox(
            "No ofrece diagnósticos, medicamentos ni dosis. Las banderas rojas se derivan antes de consultar cualquier modelo.",
        )
    }
}
