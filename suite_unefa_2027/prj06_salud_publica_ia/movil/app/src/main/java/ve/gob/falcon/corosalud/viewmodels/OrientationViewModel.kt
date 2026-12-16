package ve.gob.falcon.corosalud.viewmodels

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import ve.gob.falcon.corosalud.models.OrientationResponse
import ve.gob.falcon.corosalud.models.SafetyInfo
import ve.gob.falcon.corosalud.services.CoroRepository

data class OrientationUiState(
    val loading: Boolean = false,
    val result: OrientationResponse? = null,
    val safety: SafetyInfo? = null,
    val error: String? = null,
)

class OrientationViewModel(private val repository: CoroRepository = CoroRepository()) : ViewModel() {

    private val _state = MutableStateFlow(OrientationUiState())
    val state: StateFlow<OrientationUiState> = _state.asStateFlow()

    init {
        loadSafety()
    }

    private fun loadSafety() {
        viewModelScope.launch {
            runCatching { repository.safety() }
                .onSuccess { info -> _state.update { it.copy(safety = info) } }
        }
    }

    fun ask(text: String) {
        val clean = text.trim()
        if (clean.isEmpty() || _state.value.loading) return
        _state.update { it.copy(loading = true, error = null, result = null) }
        viewModelScope.launch {
            runCatching { repository.orient(clean) }
                .onSuccess { result -> _state.update { it.copy(loading = false, result = result) } }
                .onFailure {
                    _state.update {
                        it.copy(
                            loading = false,
                            error = "No fue posible conectar con el servicio. Si es una emergencia, acude al hospital o llama al 911 / 171.",
                        )
                    }
                }
        }
    }
}
