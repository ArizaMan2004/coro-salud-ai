package ve.edu.unefa.corosaludia.ui.screens

import android.Manifest
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Directions
import androidx.compose.material.icons.filled.MyLocation
import androidx.compose.material.icons.filled.Search
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import ve.edu.unefa.corosaludia.data.Ambulatory
import ve.edu.unefa.corosaludia.data.Labels
import ve.edu.unefa.corosaludia.data.LocationSource
import ve.edu.unefa.corosaludia.ui.components.EmptyState
import ve.edu.unefa.corosaludia.ui.components.ErrorSnackbar
import ve.edu.unefa.corosaludia.ui.components.ScreenTitle
import ve.edu.unefa.corosaludia.ui.components.SectionCard
import ve.edu.unefa.corosaludia.ui.components.StatusChip
import ve.edu.unefa.corosaludia.ui.components.Tone
import ve.edu.unefa.corosaludia.ui.components.dial
import ve.edu.unefa.corosaludia.ui.components.openMaps
import ve.edu.unefa.corosaludia.ui.theme.CoroTextMuted
import ve.edu.unefa.corosaludia.ui.viewmodels.NearbyViewModel
import ve.edu.unefa.corosaludia.ui.viewmodels.coroFactory

private val quickSpecialties = listOf(
    null to "Todos",
    "EMERGENCIA" to "Emergencia",
    "PEDIATRIA" to "Pediatría",
    "MEDICINA_GENERAL" to "Medicina general",
    "VACUNACION" to "Vacunación",
    "NEBULIZACION" to "Nebulización",
    "CONTROL_PRENATAL" to "Prenatal",
)

/** Ambulatorio abierto más cercano por GPS (Pantalla móvil 1). */
@Composable
fun NearbyScreen(snackbar: SnackbarHostState) {
    val vm: NearbyViewModel = viewModel(factory = coroFactory { NearbyViewModel(it) })
    val state by vm.state.collectAsStateWithLifecycle()
    val context = LocalContext.current

    val permission = rememberLauncherForActivityResult(ActivityResultContracts.RequestMultiplePermissions()) { vm.refresh() }

    LaunchedEffect(Unit) {
        if (state.location == null) {
            permission.launch(arrayOf(Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION))
        }
    }
    ErrorSnackbar(state.error, snackbar, vm::clearError)

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = androidx.compose.foundation.layout.PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        item { ScreenTitle("Cerca de ti", "Centros abiertos ahora", "Ambulatorios, CDI y hospital de Coro y La Vela") }

        item {
            Row(verticalAlignment = androidx.compose.ui.Alignment.CenterVertically) {
                val loc = state.location
                Text(
                    when {
                        loc == null -> "Buscando tu ubicación…"
                        loc.source == LocationSource.GPS -> "📍 Usando tu ubicación"
                        else -> "📍 ${loc.note}"
                    },
                    fontSize = 13.sp,
                    color = CoroTextMuted,
                    modifier = Modifier.weight(1f),
                )
                IconButton(onClick = { vm.refresh() }) { Icon(Icons.Filled.MyLocation, contentDescription = "Actualizar ubicación") }
            }
        }

        item {
            Row(Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                quickSpecialties.forEach { (code, label) ->
                    FilterChip(selected = state.specialty == code, onClick = { vm.selectSpecialty(code) }, label = { Text(label) })
                }
            }
        }

        if (state.loading) item { LinearProgressIndicator(Modifier.fillMaxWidth()) }

        if (!state.loading && state.location != null && state.centers.isEmpty()) {
            item { EmptyState("No hay centros abiertos con esa especialidad en este momento. Si es urgente, acude a la emergencia del hospital o llama al 911.") }
        }

        items(state.centers, key = { it.id }) { center -> CenterCard(center, onRoute = { openMaps(context, center.location.lat, center.location.lng, center.name) }, onCall = center.phone?.substringBefore('/')?.filter { it.isDigit() }?.takeIf { it.length >= 3 }?.let { number -> { dial(context, number) } }) }

        item {
            SectionCard {
                Text("¿Buscas un insumo o vacuna?", fontWeight = FontWeight.Bold)
                OutlinedTextField(
                    value = state.supplyQuery,
                    onValueChange = vm::onSupplyQuery,
                    modifier = Modifier.fillMaxWidth(),
                    placeholder = { Text("Ej.: toxoide, insulina, nebulización") },
                    singleLine = true,
                    trailingIcon = { IconButton(onClick = vm::searchSupply) { Icon(Icons.Filled.Search, contentDescription = "Buscar insumo") } },
                    keyboardOptions = KeyboardOptions(imeAction = ImeAction.Search),
                    keyboardActions = KeyboardActions(onSearch = { vm.searchSupply() }),
                )
                if (state.searchingSupply) LinearProgressIndicator(Modifier.fillMaxWidth())
                state.supplyResult?.let { r ->
                    val results = r.results.orEmpty()
                    when {
                        r.supplies.isNullOrEmpty() -> Text("No encontramos ese insumo en el catálogo.", color = CoroTextMuted, fontSize = 13.sp)
                        results.isEmpty() -> Text("Ningún centro reporta existencia por ahora.", color = CoroTextMuted, fontSize = 13.sp)
                        else -> results.forEach { row ->
                            Row(Modifier.fillMaxWidth().padding(vertical = 4.dp), verticalAlignment = androidx.compose.ui.Alignment.CenterVertically) {
                                androidx.compose.foundation.layout.Column(Modifier.weight(1f)) {
                                    Text(row.supply.name, fontWeight = FontWeight.SemiBold, fontSize = 14.sp)
                                    Text("${row.center.name} ${Labels.distance(row.center.distanceMeters)}", fontSize = 12.sp, color = CoroTextMuted)
                                    if (row.supply.requiresPrescription) Text("Requiere orden médica", fontSize = 11.sp, color = CoroTextMuted)
                                }
                                StatusChip(Labels.stock[row.stockState] ?: row.stockState, if (row.stockState == "DISPONIBLE") Tone.BLUE else Tone.AMBER)
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun CenterCard(center: Ambulatory, onRoute: () -> Unit, onCall: (() -> Unit)?) {
    SectionCard {
        Row(verticalAlignment = androidx.compose.ui.Alignment.CenterVertically) {
            Text(center.name, fontWeight = FontWeight.Bold, modifier = Modifier.weight(1f))
            Text(Labels.distance(center.distanceMeters), fontSize = 13.sp, fontWeight = FontWeight.SemiBold)
        }
        Text("${Labels.parishOf(center.parish)}${center.address?.let { " · $it" } ?: ""}", fontSize = 12.sp, color = CoroTextMuted)
        Row(Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
            StatusChip(if (center.openNow) "Abierto" else "Cerrado", if (center.openNow) Tone.GREEN else Tone.RED)
            center.activeGuards.orEmpty().forEach { StatusChip(Labels.specialtyOf(it.specialty), Tone.BLUE) }
        }
        if (center.possiblyOutdated) Text("Datos con más de 24 h: confirma antes de ir.", fontSize = 12.sp, color = CoroTextMuted)
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            OutlinedButton(onClick = onRoute) {
                Icon(Icons.Filled.Directions, contentDescription = null)
                Text("  Cómo llegar")
            }
            if (onCall != null) TextButton(onClick = onCall) { Text("Llamar") }
        }
    }
}
