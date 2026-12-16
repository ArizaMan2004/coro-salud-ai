package ve.gob.falcon.corosalud.screens

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import ve.gob.falcon.corosalud.components.ErrorBanner
import ve.gob.falcon.corosalud.components.LoadingRow
import ve.gob.falcon.corosalud.components.SectionTitle
import ve.gob.falcon.corosalud.components.StatusBadge
import ve.gob.falcon.corosalud.ui.theme.CoroTextMuted
import ve.gob.falcon.corosalud.viewmodels.SuppliesViewModel

@Composable
fun SuppliesScreen(viewModel: SuppliesViewModel = viewModel()) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    var code by remember { mutableStateOf("") }

    LazyColumn(
        Modifier
            .fillMaxSize()
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        item { SectionTitle("Insumos y vacunas", "Inventario institucional con trazabilidad QR") }

        item {
            Row(
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                OutlinedTextField(
                    value = code,
                    onValueChange = { code = it },
                    label = { Text("Código de trazabilidad") },
                    singleLine = true,
                    modifier = Modifier.weight(1f),
                )
                Button(onClick = { viewModel.verify(code) }, enabled = code.isNotBlank()) {
                    Text("Verificar")
                }
            }
        }

        state.verificationError?.let { message -> item { ErrorBanner(message) } }

        state.verification?.let { result ->
            item {
                Card(Modifier.fillMaxWidth()) {
                    Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                        Text(result.name, fontWeight = FontWeight.Bold)
                        Text(
                            result.facilityName,
                            style = MaterialTheme.typography.bodySmall,
                            color = CoroTextMuted,
                        )
                        Text("Lote: ${result.lot.ifBlank { "—" }}", style = MaterialTheme.typography.bodySmall)
                        Text("Cantidad: ${result.quantity} ${result.unit}", style = MaterialTheme.typography.bodySmall)
                        StatusBadge(result.status)
                    }
                }
            }
        }

        if (state.loading) item { LoadingRow() }
        state.error?.let { message -> item { ErrorBanner(message) } }

        items(state.items, key = { it.id }) { supply ->
            Card(Modifier.fillMaxWidth()) {
                Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                    Row(
                        Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Text(supply.name, fontWeight = FontWeight.Bold, modifier = Modifier.weight(1f))
                        StatusBadge(supply.status)
                    }
                    Text(
                        supply.facilityName,
                        style = MaterialTheme.typography.bodySmall,
                        color = CoroTextMuted,
                    )
                    Text(
                        "${supply.quantity} ${supply.unit} · lote ${supply.lot.ifBlank { "—" }}",
                        style = MaterialTheme.typography.bodySmall,
                    )
                }
            }
        }
    }
}
