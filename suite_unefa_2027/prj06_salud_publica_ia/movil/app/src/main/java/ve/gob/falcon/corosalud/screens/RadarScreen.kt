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
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.FilterChip
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import ve.gob.falcon.corosalud.components.ErrorBanner
import ve.gob.falcon.corosalud.components.LoadingRow
import ve.gob.falcon.corosalud.components.SectionTitle
import ve.gob.falcon.corosalud.components.StatCard
import ve.gob.falcon.corosalud.ui.theme.CoroGreen
import ve.gob.falcon.corosalud.ui.theme.CoroTextMuted
import ve.gob.falcon.corosalud.viewmodels.RadarViewModel

private val sampleParishes = listOf(
    "Santa Ana", "San Antonio", "San Gabriel", "Guzmán Guillermo", "Municipio Colina",
)
private val symptomCategories = listOf(
    "respiratorio", "gastrointestinal", "febril", "vectorial", "otro",
)

@Composable
fun RadarScreen(viewModel: RadarViewModel = viewModel()) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    var text by remember { mutableStateOf("") }
    var parish by remember { mutableStateOf("San Antonio") }
    var category by remember { mutableStateOf("febril") }

    // Centro de Coro: [longitud, latitud]
    val coordinates = listOf(-69.6734, 11.4045)

    LazyColumn(
        Modifier
            .fillMaxSize()
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        item {
            SectionTitle(
                "Radar epidemiológico",
                "Señales agregadas · 5 reportes, 0,82 similitud, 500 m, 24 h",
            )
        }

        state.stats?.let { stats ->
            item {
                Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    StatCard("Reportes 24 h", stats.totalReports.toString(), Modifier.weight(1f))
                    StatCard("Parroquias", stats.byParish.size.toString(), Modifier.weight(1f))
                    StatCard("Umbral", stats.radarRule.minimumReports.toString(), Modifier.weight(1f))
                }
            }
        }

        item { Text("Enviar señal comunitaria", style = MaterialTheme.typography.titleMedium) }

        item {
            LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                items(sampleParishes) { name ->
                    FilterChip(
                        selected = parish == name,
                        onClick = { parish = name },
                        label = { Text(name) },
                    )
                }
            }
        }

        item {
            LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                items(symptomCategories) { value ->
                    FilterChip(
                        selected = category == value,
                        onClick = { category = value },
                        label = { Text(categoryLabel(value)) },
                    )
                }
            }
        }

        item {
            OutlinedTextField(
                value = text,
                onValueChange = { if (it.length <= 600) text = it },
                label = { Text("Descripción breve") },
                minLines = 2,
                modifier = Modifier.fillMaxWidth(),
                supportingText = { Text("${text.length} / 600") },
            )
        }

        item {
            Button(
                onClick = {
                    viewModel.submit(parish, category, text, coordinates)
                    text = ""
                },
                enabled = text.isNotBlank() && !state.submitting,
                modifier = Modifier.fillMaxWidth(),
            ) {
                Text(if (state.submitting) "Enviando…" else "Compartir señal comunitaria")
            }
        }

        state.message?.let { message ->
            item {
                if (state.isError) {
                    ErrorBanner(message)
                } else {
                    Text(message, style = MaterialTheme.typography.bodySmall, color = CoroGreen)
                }
            }
        }

        if (state.loading) item { LoadingRow() }

        item {
            Text(
                "No se almacena el texto original. Solo el vector y la ubicación, con expiración de 7 días.",
                style = MaterialTheme.typography.bodySmall,
                color = CoroTextMuted,
            )
        }

        state.stats?.let { stats ->
            item {
                Card(Modifier.fillMaxWidth()) {
                    Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                        Text("Distribución 24 h", style = MaterialTheme.typography.titleMedium)
                        stats.byCategory.forEach { item ->
                            Row(
                                Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                            ) {
                                Text(categoryLabel(item.category), style = MaterialTheme.typography.bodySmall)
                                Text(item.count.toString(), style = MaterialTheme.typography.bodySmall)
                            }
                        }
                    }
                }
            }
        }
    }
}

private fun categoryLabel(category: String): String = when (category) {
    "respiratorio" -> "Respiratorio"
    "gastrointestinal" -> "Gastrointestinal"
    "febril" -> "Febril"
    "vectorial" -> "Vectorial"
    else -> "Otro"
}
