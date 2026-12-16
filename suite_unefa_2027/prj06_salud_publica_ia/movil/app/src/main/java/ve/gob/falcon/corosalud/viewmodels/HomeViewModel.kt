package ve.gob.falcon.corosalud.viewmodels

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import ve.gob.falcon.corosalud.models.CatalogSummary
import ve.gob.falcon.corosalud.services.CoroRepository

data class HomeUiState(
    val loading: Boolean = false,
    val summary: CatalogSummary? = null,
    val error: String? = null,
)

class HomeViewModel(private val repository: CoroRepository = CoroRepository()) : ViewModel() {

    private val _state = MutableStateFlow(HomeUiState())
    val state: StateFlow<HomeUiState> = _state.asStateFlow()

    init {
        refresh()
    }

    fun refresh() {
        if (_state.value.loading) return
        _state.update { it.copy(loading = true, error = null) }
        viewModelScope.launch {
            runCatching { repository.summary() }
                .onSuccess { summary -> _state.update { it.copy(loading = false, summary = summary) } }
                .onFailure {
                    _state.update {
                        it.copy(loading = false, error = "No se pudo cargar el resumen. Revisa tu conexión.")
                    }
                }
        }
    }
}
