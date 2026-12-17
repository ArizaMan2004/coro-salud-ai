package ve.edu.unefa.corosaludia.ui.viewmodels

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import ve.edu.unefa.corosaludia.AppContainer
import ve.edu.unefa.corosaludia.data.Ambulatory
import ve.edu.unefa.corosaludia.data.AvailabilityResponse
import ve.edu.unefa.corosaludia.data.UserLocation

data class NearbyState(
    val location: UserLocation? = null,
    val specialty: String? = null,
    val centers: List<Ambulatory> = emptyList(),
    val loading: Boolean = false,
    val error: String? = null,
    val supplyQuery: String = "",
    val supplyResult: AvailabilityResponse? = null,
    val searchingSupply: Boolean = false,
)

/** Pantalla "Cerca": ambulatorio abierto más cercano por GPS + búsqueda de insumos. */
class NearbyViewModel(private val c: AppContainer) : ViewModel() {
    private val _state = MutableStateFlow(NearbyState())
    val state: StateFlow<NearbyState> = _state.asStateFlow()

    /** Pide la ubicación (o usa el centro de Coro) y busca centros abiertos. */
    fun refresh() {
        viewModelScope.launch {
            _state.update { it.copy(loading = true, error = null) }
            val location = c.location.refresh()
            _state.update { it.copy(location = location) }
            loadCenters()
        }
    }

    fun selectSpecialty(code: String?) {
        _state.update { it.copy(specialty = code) }
        viewModelScope.launch { loadCenters() }
    }

    fun onSupplyQuery(text: String) = _state.update { it.copy(supplyQuery = text) }

    fun searchSupply() {
        val query = _state.value.supplyQuery.trim()
        if (query.length < 2) return
        viewModelScope.launch {
            _state.update { it.copy(searchingSupply = true, error = null) }
            c.repository.findSupply(query, _state.value.location?.point)
                .onSuccess { r -> _state.update { it.copy(supplyResult = r, searchingSupply = false) } }
                .onFailure { e -> _state.update { it.copy(error = e.message, searchingSupply = false) } }
        }
    }

    fun clearError() = _state.update { it.copy(error = null) }

    private suspend fun loadCenters() {
        val location = _state.value.location ?: return
        _state.update { it.copy(loading = true) }
        c.repository.nearestOpen(location.point, _state.value.specialty)
            .onSuccess { list -> _state.update { it.copy(centers = list, loading = false) } }
            .onFailure { e -> _state.update { it.copy(error = e.message, loading = false) } }
    }
}
