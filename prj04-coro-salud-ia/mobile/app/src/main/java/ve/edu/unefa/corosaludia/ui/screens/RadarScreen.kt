package ve.edu.unefa.corosaludia.ui.screens

import android.Manifest
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.material3.Button
import androidx.compose.material3.FilterChip
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import ve.edu.unefa.corosaludia.data.Labels
import ve.edu.unefa.corosaludia.ui.components.Disclaimer
import ve.edu.unefa.corosaludia.ui.components.EmergencyCallButton
import ve.edu.unefa.corosaludia.ui.components.EmptyState
import ve.edu.unefa.corosaludia.ui.components.ErrorSnackbar
import ve.edu.unefa.corosaludia.ui.components.LabeledRow
import ve.edu.unefa.corosaludia.ui.components.ScreenTitle
import ve.edu.unefa.corosaludia.ui.components.SectionCard
import ve.edu.unefa.corosaludia.ui.components.StatusChip
import ve.edu.unefa.corosaludia.ui.components.Tone
import ve.edu.unefa.corosaludia.ui.theme.CoroRedSoft
import ve.edu.unefa.corosaludia.ui.theme.CoroTextMuted
import ve.edu.unefa.corosaludia.ui.viewmodels.RadarViewModel
import ve.edu.unefa.corosaludia.ui.viewmodels.coroFactory

/** Radar epidemiológico y reporte comunitario anónimo. */
@Composable
fun RadarScreen(snackbar: SnackbarHostState) {
    val vm: RadarViewModel = viewModel(factory = coroFactory { RadarViewModel(it) })
    val state by vm.state.collectAsStateWithLifecycle()
    val context = LocalContext.current
    ErrorSnackbar(state.error, snackbar, vm::clearError)

    DisposableEffect(Unit) {
        vm.startPolling()
        onDispose { vm.stopPolling() }
    }

    val permission = rememberLauncherForActivityResult(ActivityResultContracts.RequestMultiplePermissions()) { vm.submit() }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        item { ScreenTitle("Radar epidemiológico", "Alertas en tu comunidad", "Se actualiza cada 30 segundos") }

        state.stats?.let { s ->
            item {
                SectionCard {
                    LabeledRow("Reportes en 24 h", s.total.toString())
                    LabeledRow("Alertas abiertas", s.activeAlerts.toString())
                    Text(
                        "Alerta automática con ≥${s.rule.minReports} reportes parecidos en ${s.rule.radiusMeters} m dentro de ${s.rule.windowHours} h.",
                        fontSize = 12.sp,
                        color = CoroTextMuted,
                    )
                }
            }
        }

        if (state.alerts.isEmpty()) item { EmptyState("No hay alertas abiertas en Coro y La Vela.") }
        items(state.alerts, key = { it.id }) { a ->
            SectionCard(highlight = CoroRedSoft) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text("${Labels.symptom[a.symptomCategory] ?: a.symptomCategory} · ${Labels.parishOf(a.parish)}", fontWeight = FontWeight.Bold, modifier = Modifier.weight(1f))
                    StatusChip(if (a.severity == "ALTA") "Alta" else "Preventiva", if (a.severity == "ALTA") Tone.RED else Tone.AMBER)
                }
                Text("${a.reportCount} reportes similares en ${a.radiusMeters} m", fontSize = 13.sp)
                Text(a.recommendation, fontSize = 13.sp)
                Disclaimer("Alerta preventiva automática: la valida el equipo epidemiológico.")
            }
        }

        item {
            SectionCard {
                Text("Reportar síntomas en mi comunidad", fontWeight = FontWeight.Bold)
                Text("Anónimo: no guardamos tu texto ni tus datos. Tu sector se redondea a ~100 m y a los 7 días se archiva sin los detalles.", fontSize = 12.sp, color = CoroTextMuted)
                OutlinedTextField(
                    value = state.text,
                    onValueChange = vm::onText,
                    modifier = Modifier.fillMaxWidth(),
                    placeholder = { Text("Ej.: varios vecinos con fiebre y dolor de cabeza") },
                    minLines = 3,
                )
                Text("Edad de los afectados", fontSize = 12.sp, color = CoroTextMuted)
                Row(Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    Labels.ageRanges.forEach { (code, label) ->
                        FilterChip(selected = state.ageRange == code, onClick = { vm.onAge(code) }, label = { Text(label) })
                    }
                }
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text("Personas afectadas: ${state.affected}", fontSize = 13.sp, modifier = Modifier.weight(1f))
                    TextButton(onClick = { vm.onAffected(state.affected - 1) }) { Text("−") }
                    TextButton(onClick = { vm.onAffected(state.affected + 1) }) { Text("+") }
                }
                Button(
                    onClick = { permission.launch(arrayOf(Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION)) },
                    enabled = state.text.trim().length >= 10 && !state.sending,
                    modifier = Modifier.fillMaxWidth(),
                ) { Text(if (state.sending) "Enviando…" else "Enviar reporte anónimo") }

                state.result?.let { r ->
                    Text(r.message, fontSize = 13.sp, fontWeight = if (r.emergency) FontWeight.Bold else FontWeight.Normal)
                    if (r.emergency) EmergencyCallButton(context)
                    if (r.alert != null) Text("Tu reporte se sumó a una alerta activa en tu sector.", fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                    Disclaimer(r.disclaimer)
                }
            }
        }
    }
}
