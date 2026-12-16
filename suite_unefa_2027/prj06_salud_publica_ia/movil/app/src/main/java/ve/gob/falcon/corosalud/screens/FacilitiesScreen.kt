package ve.gob.falcon.corosalud.screens

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Card
import androidx.compose.material3.FilterChip
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import ve.gob.falcon.corosalud.components.ErrorBanner
import ve.gob.falcon.corosalud.components.LoadingRow
import ve.gob.falcon.corosalud.components.SectionTitle
import ve.gob.falcon.corosalud.models.Facility
import ve.gob.falcon.corosalud.ui.theme.CoroGreen
import ve.gob.falcon.corosalud.ui.theme.CoroGreenSoft
import ve.gob.falcon.corosalud.ui.theme.CoroRed
import ve.gob.falcon.corosalud.ui.theme.CoroTextMuted
import ve.gob.falcon.corosalud.viewmodels.FacilitiesViewModel

private val parishes = listOf<String?>(
    null, "San Antonio", "Santa Ana", "San Gabriel", "Guzmán Guillermo", "Municipio Colina",
)

@Composable
fun FacilitiesScreen(viewModel: FacilitiesViewModel = viewModel()) {
    val state by viewModel.state.collectAsStateWithLifecycle()

    LazyColumn(
        Modifier
            .fillMaxSize()
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        item { SectionTitle("Red ambulatoria", "Centros de Coro y eje Coro–La Vela") }

        item {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                Text("Solo guardia activa", style = MaterialTheme.typography.bodySmall)
                Switch(checked = state.onlyOnCall, onCheckedChange = viewModel::setOnlyOnCall)
            }
        }

        item {
            LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                items(parishes) { parish ->
                    FilterChip(
                        selected = state.parish == parish,
                        onClick = { viewModel.setParish(parish) },
                        label = { Text(parish ?: "Todas") },
                    )
                }
            }
        }

        if (state.loading) item { LoadingRow() }
        state.error?.let { message -> item { ErrorBanner(message) } }

        items(state.items, key = { it.id }) { facility ->
            FacilityCard(facility)
        }

        if (!state.loading && state.items.isEmpty() && state.error == null) {
            item {
                Text(
                    "No hay centros que coincidan con los filtros.",
                    style = MaterialTheme.typography.bodySmall,
                    color = CoroTextMuted,
                )
            }
        }
    }
}

@Composable
private fun FacilityCard(facility: Facility) {
    Card(Modifier.fillMaxWidth()) {
        Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
            Row(
                Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.Top,
            ) {
                Text(
                    facility.name,
                    fontWeight = FontWeight.Bold,
                    modifier = Modifier.weight(1f),
                )
                if (facility.onCall.active) {
                    Surface(color = CoroGreenSoft, shape = RoundedCornerShape(50)) {
                        Text(
                            "Guardia",
                            Modifier.padding(horizontal = 8.dp, vertical = 2.dp),
                            style = MaterialTheme.typography.labelSmall,
                            color = CoroGreen,
                        )
                    }
                }
            }
            Text(
                "${facility.parish} · ${facility.address}",
                style = MaterialTheme.typography.bodySmall,
                color = CoroTextMuted,
            )
            Text(
                "Guardia: ${facility.onCall.schedule.ifBlank { "Por confirmar" }}",
                style = MaterialTheme.typography.bodySmall,
            )
            Text(
                "Horario: ${facility.openingHours.joinToString(" · ").ifBlank { "Por confirmar" }}",
                style = MaterialTheme.typography.bodySmall,
            )
            if (facility.emergencyCenter) {
                Text("Centro de emergencia", style = MaterialTheme.typography.labelSmall, color = CoroRed)
            }
            if (facility.locationPrecision == "approximate") {
                Text(
                    "Ubicación aproximada de referencia",
                    style = MaterialTheme.typography.labelSmall,
                    color = CoroTextMuted,
                )
            }
        }
    }
}
