package ve.gob.falcon.corosalud.screens

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import ve.gob.falcon.corosalud.components.DisclaimerBox
import ve.gob.falcon.corosalud.components.EmergencyStrip
import ve.gob.falcon.corosalud.components.ErrorBanner
import ve.gob.falcon.corosalud.components.LoadingRow
import ve.gob.falcon.corosalud.components.SectionTitle
import ve.gob.falcon.corosalud.components.StatCard
import ve.gob.falcon.corosalud.ui.theme.CoroTextMuted
import ve.gob.falcon.corosalud.viewmodels.HomeViewModel

@Composable
fun HomeScreen(viewModel: HomeViewModel = viewModel()) {
    val state by viewModel.state.collectAsStateWithLifecycle()

    Column(
        Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        SectionTitle(
            "Coro Salud Pública IA",
            "Orientación preventiva · Municipio Miranda y eje Coro–La Vela",
        )
        EmergencyStrip()
        state.error?.let { ErrorBanner(it) }
        if (state.loading && state.summary == null) LoadingRow()

        state.summary?.let { summary ->
            Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                StatCard("Centros", summary.facilities.toString(), Modifier.weight(1f))
                StatCard("Guardias", summary.activeOnCall.toString(), Modifier.weight(1f))
            }
            Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                StatCard("Insumos", summary.supplies.toString(), Modifier.weight(1f))
                StatCard("Protocolos", summary.protocols.toString(), Modifier.weight(1f))
            }
            Card(Modifier.fillMaxWidth()) {
                Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text("Centros por parroquia", style = MaterialTheme.typography.titleMedium)
                    summary.byParish.forEach { item ->
                        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                            Text(item.parish, style = MaterialTheme.typography.bodySmall)
                            Text(item.count.toString(), style = MaterialTheme.typography.bodySmall)
                        }
                        HorizontalDivider()
                    }
                }
            }
            Text(summary.dataQualityNote, style = MaterialTheme.typography.bodySmall, color = CoroTextMuted)
        }

        Button(onClick = { viewModel.refresh() }, modifier = Modifier.fillMaxWidth()) {
            Text("Actualizar")
        }
        DisclaimerBox(
            "Orientación general de salud pública: no constituye diagnóstico ni reemplaza la valoración de un profesional sanitario.",
        )
    }
}
