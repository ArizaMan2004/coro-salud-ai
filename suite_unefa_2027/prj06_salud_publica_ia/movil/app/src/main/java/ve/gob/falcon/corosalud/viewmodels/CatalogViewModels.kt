package ve.gob.falcon.corosalud.viewmodels

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import ve.gob.falcon.corosalud.models.Facility
import ve.gob.falcon.corosalud.models.Supply
import ve.gob.falcon.corosalud.models.SupplyVerification
import ve.gob.falcon.corosalud.services.CoroRepository

data class FacilitiesUiState(
    val loading: Boolean = false,
    val items: List<Facility> = emptyList(),
    val error: String? = null,
    val parish: String? = null,
    val onlyOnCall: Boolean = false,
)

class FacilitiesViewModel(private val repository: CoroRepository = CoroRepository()) : ViewModel() {

    private val _state = MutableStateFlow(FacilitiesUiState())
    val state: StateFlow<FacilitiesUiState> = _state.asStateFlow()

    init {
        load()
    }

    fun setParish(parish: String?) {
        _state.update { it.copy(parish = parish) }
        load()
    }

    fun setOnlyOnCall(value: Boolean) {
        _state.update { it.copy(onlyOnCall = value) }
        load()
    }

    fun load() {
        if (_state.value.loading) return
        val current = _state.value
        _state.update { it.copy(loading = true, error = null) }
        viewModelScope.launch {
            runCatching {
                repository.facilities(
                    parish = current.parish,
                    onCall = if (current.onlyOnCall) true else null,
                )
            }
                .onSuccess { items -> _state.update { it.copy(loading = false, items = items) } }
                .onFailure {
                    _state.update { it.copy(loading = false, error = "No se pudo cargar el directorio de centros.") }
                }
        }
    }
}

data class SuppliesUiState(
    val loading: Boolean = false,
    val items: List<Supply> = emptyList(),
    val error: String? = null,
    val verification: SupplyVerification? = null,
    val verificationError: String? = null,
)

class SuppliesViewModel(private val repository: CoroRepository = CoroRepository()) : ViewModel() {

    private val _state = MutableStateFlow(SuppliesUiState())
    val state: StateFlow<SuppliesUiState> = _state.asStateFlow()

    init {
        load()
    }

    fun load(status: String? = null) {
        if (_state.value.loading) return
        _state.update { it.copy(loading = true, error = null) }
        viewModelScope.launch {
            runCatching { repository.supplies(status = status) }
                .onSuccess { items -> _state.update { it.copy(loading = false, items = items) } }
                .onFailure {
                    _state.update { it.copy(loading = false, error = "No se pudo cargar el inventario.") }
                }
        }
    }

    fun verify(code: String) {
        val clean = code.trim()
        if (clean.isEmpty()) return
        _state.update { it.copy(verification = null, verificationError = null) }
        viewModelScope.launch {
            runCatching { repository.verify(clean) }
                .onSuccess { result -> _state.update { it.copy(verification = result) } }
                .onFailure {
                    _state.update {
                        it.copy(verificationError = "Código no verificado. Confírmalo con el establecimiento de salud.")
                    }
                }
        }
    }
}
