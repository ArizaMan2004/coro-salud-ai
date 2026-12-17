package ve.edu.unefa.corosaludia.ui.screens

import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.material3.FilterChip
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import ve.edu.unefa.corosaludia.data.Labels
import ve.edu.unefa.corosaludia.ui.components.EmptyState
import ve.edu.unefa.corosaludia.ui.components.ErrorSnackbar
import ve.edu.unefa.corosaludia.ui.components.ScreenTitle
import ve.edu.unefa.corosaludia.ui.components.SectionCard
import ve.edu.unefa.corosaludia.ui.components.StatusChip
import ve.edu.unefa.corosaludia.ui.components.Tone
import ve.edu.unefa.corosaludia.ui.theme.CoroTextMuted
import ve.edu.unefa.corosaludia.ui.viewmodels.CampaignsViewModel
import ve.edu.unefa.corosaludia.ui.viewmodels.coroFactory

/** Jornadas de vacunación, control prenatal y otras jornadas preventivas. */
@Composable
fun CampaignsScreen(snackbar: SnackbarHostState) {
    val vm: CampaignsViewModel = viewModel(factory = coroFactory { CampaignsViewModel(it) })
    val state by vm.state.collectAsStateWithLifecycle()
    ErrorSnackbar(state.error, snackbar, vm::clearError)

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        item { ScreenTitle("Jornadas", "Vacunación y jornadas de salud", "Programadas por la red de salud pública de Coro y La Vela") }
        item {
            Row(Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                FilterChip(selected = state.parish == null, onClick = { vm.selectParish(null) }, label = { Text("Todas") })
                Labels.parish.forEach { (code, label) ->
                    FilterChip(selected = state.parish == code, onClick = { vm.selectParish(code) }, label = { Text(label) })
                }
            }
        }
        if (state.loading) item { LinearProgressIndicator(Modifier.fillMaxWidth()) }
        if (!state.loading && state.campaigns.isEmpty()) item { EmptyState("No hay jornadas programadas por ahora en esta parroquia.") }
        items(state.campaigns, key = { it.id }) { c ->
            SectionCard {
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    StatusChip(Labels.campaignType[c.type] ?: c.type, Tone.BLUE)
                    if (c.campaignState == "EN_CURSO") StatusChip("En curso", Tone.GREEN)
                }
                Text(c.title, fontWeight = FontWeight.Bold)
                Text("📅 ${Labels.dateTime(c.startsAt)} – ${Labels.time(c.endsAt)}", fontSize = 13.sp)
                Text("📍 ${c.ambulatory?.name ?: c.place ?: "Lugar por confirmar"}", fontSize = 13.sp)
                Text("Parroquias: ${Labels.parishes(c.parishes)}", fontSize = 12.sp, color = CoroTextMuted)
                c.targetGroup?.let { Text("Dirigida a: $it", fontSize = 12.sp, color = CoroTextMuted) }
                c.description?.let { Text(it, fontSize = 13.sp) }
            }
        }
        item { Text("Lleva tu tarjeta de vacunación o carnet prenatal si lo tienes.", fontSize = 12.sp, color = CoroTextMuted) }
    }
}
