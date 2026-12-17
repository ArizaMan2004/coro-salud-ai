package ve.edu.unefa.corosaludia.ui.viewmodels

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import ve.edu.unefa.corosaludia.AppContainer
import ve.edu.unefa.corosaludia.data.Campaign

data class CampaignsState(
    val parish: String? = null,
    val campaigns: List<Campaign> = emptyList(),
    val loading: Boolean = false,
    val error: String? = null,
)

/** Pantalla "Jornadas": vacunación, control prenatal y otras jornadas preventivas. */
class CampaignsViewModel(private val c: AppContainer) : ViewModel() {
    private val _state = MutableStateFlow(CampaignsState())
    val state: StateFlow<CampaignsState> = _state.asStateFlow()

    init {
        load()
    }

    fun selectParish(parish: String?) {
        _state.update { it.copy(parish = parish) }
        load()
    }

    fun load() {
        viewModelScope.launch {
            _state.update { it.copy(loading = true, error = null) }
            c.repository.campaigns(_state.value.parish)
                .onSuccess { list -> _state.update { it.copy(campaigns = list, loading = false) } }
                .onFailure { e -> _state.update { it.copy(error = e.message, loading = false) } }
        }
    }

    fun clearError() = _state.update { it.copy(error = null) }
}
