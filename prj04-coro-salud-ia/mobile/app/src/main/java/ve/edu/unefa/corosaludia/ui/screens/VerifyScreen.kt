package ve.edu.unefa.corosaludia.ui.screens

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.QrCodeScanner
import androidx.compose.material3.Button
import androidx.compose.material3.Icon
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import com.google.mlkit.vision.barcode.common.Barcode
import com.google.mlkit.vision.codescanner.GmsBarcodeScannerOptions
import com.google.mlkit.vision.codescanner.GmsBarcodeScanning
import ve.edu.unefa.corosaludia.data.Labels
import ve.edu.unefa.corosaludia.ui.components.ErrorSnackbar
import ve.edu.unefa.corosaludia.ui.components.LabeledRow
import ve.edu.unefa.corosaludia.ui.components.ScreenTitle
import ve.edu.unefa.corosaludia.ui.components.SectionCard
import ve.edu.unefa.corosaludia.ui.theme.CoroGreenSoft
import ve.edu.unefa.corosaludia.ui.theme.CoroRedSoft
import ve.edu.unefa.corosaludia.ui.theme.CoroTextMuted
import ve.edu.unefa.corosaludia.ui.viewmodels.VerifyViewModel
import ve.edu.unefa.corosaludia.ui.viewmodels.coroFactory

/**
 * Verificación de comprobantes QR de entrega de insumos.
 * Usa el escáner de Google Play services: no necesita permiso de cámara en la app.
 */
@Composable
fun VerifyScreen(snackbar: SnackbarHostState) {
    val vm: VerifyViewModel = viewModel(factory = coroFactory { VerifyViewModel(it) })
    val state by vm.state.collectAsStateWithLifecycle()
    val context = LocalContext.current
    ErrorSnackbar(state.error, snackbar, vm::clearError)

    val scan: () -> Unit = {
        val options = GmsBarcodeScannerOptions.Builder()
            .setBarcodeFormats(Barcode.FORMAT_QR_CODE)
            .enableAutoZoom()
            .build()
        GmsBarcodeScanning.getClient(context, options)
            .startScan()
            .addOnSuccessListener { barcode -> barcode.rawValue?.let { vm.verify(it) } }
            .addOnFailureListener { vm.scanFailed("No se pudo abrir el lector QR. Escribe el código a mano.") }
    }

    Column(
        Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        ScreenTitle("Comprobantes", "Verificar entrega de insumos", "Escanea el QR del comprobante que te dio el centro de salud.")

        Button(onClick = scan, modifier = Modifier.fillMaxWidth()) {
            Icon(Icons.Filled.QrCodeScanner, contentDescription = null)
            Text("  Escanear código QR")
        }

        SectionCard {
            Text("¿No puedes escanear?", fontWeight = FontWeight.SemiBold)
            OutlinedTextField(
                value = state.manualCode,
                onValueChange = vm::onManualCode,
                modifier = Modifier.fillMaxWidth(),
                label = { Text("Código de 12 caracteres") },
                singleLine = true,
                keyboardOptions = KeyboardOptions(imeAction = ImeAction.Done),
                keyboardActions = KeyboardActions(onDone = { vm.verify() }),
            )
            OutlinedButton(onClick = { vm.verify() }, enabled = state.manualCode.isNotBlank() && !state.checking) { Text("Verificar") }
        }

        if (state.checking) LinearProgressIndicator(Modifier.fillMaxWidth())

        state.result?.let { r ->
            SectionCard(highlight = if (r.valid) CoroGreenSoft else CoroRedSoft) {
                Text(if (r.valid) "✅ Comprobante válido" else "❌ Comprobante no válido", fontWeight = FontWeight.Bold, fontSize = 18.sp)
                Text(r.message, fontSize = 13.sp)
                r.delivery?.let { d ->
                    LabeledRow("Insumo", d.supply?.name ?: "—")
                    LabeledRow("Cantidad", d.quantity.toString())
                    LabeledRow("Centro", d.center?.name ?: "—")
                    LabeledRow("Fecha", Labels.dateTime(d.deliveredAt))
                    d.voidReason?.let { LabeledRow("Motivo de anulación", it) }
                }
            }
        }

        Text(
            "El comprobante no contiene datos personales: solo qué se entregó, cuánto, dónde y cuándo.",
            fontSize = 12.sp,
            color = CoroTextMuted,
        )
    }
}
