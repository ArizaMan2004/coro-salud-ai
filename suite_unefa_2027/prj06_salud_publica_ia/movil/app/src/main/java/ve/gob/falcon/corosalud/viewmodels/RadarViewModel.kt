package ve.gob.falcon.corosalud.viewmodels

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import ve.gob.falcon.corosalud.models.RadarStats
import ve.gob.falcon.corosalud.models.ReportInput
import ve.gob.falcon.corosalud.services.CoroRepository

data class RadarUiState(
    val loading: Boolean = false,
    val stats: RadarStats? = null,
    val submitting: Boolean = false,
    val message: String? = null,
    val isError: Boolean = false,
)

class RadarViewModel(private val repository: CoroRepository = CoroRepository()) : ViewModel() {

    private val _state = MutableStateFlow(RadarUiState())
    val state: StateFlow<RadarUiState> = _state.asStateFlow()

    init {
        refresh()
    }

    fun refresh() {
        if (_state.value.loading) return
        _state.update { it.copy(loading = true) }
        viewModelScope.launch {
            runCatching { repository.stats() }
                .onSuccess { stats -> _state.update { it.copy(loading = false, stats = stats) } }
                .onFailure { _state.update { it.copy(loading = false) } }
        }
    }

    fun submit(parish: String, category: String, text: String, coordinates: List<Double>) {
        val clean = text.trim()
        if (clean.isEmpty() || _state.value.submitting) return
        _state.update { it.copy(submitting = true, message = null, isError = false) }
        viewModelScope.launch {
            runCatching {
                repository.report(
                    ReportInput(
                        symptomCategory = category,
                        text = clean,
                        coordinates = coordinates,
                        parish = parish,
                    )
                )
            }
                .onSuccess { result ->
                    val message = when {
                        result.emergency == true -> "${result.response.orEmpty()} ${result.disclaimer.orEmpty()}".trim()
                        result.alert != null -> "Señal recibida. Se activó una alerta agregada (${result.alert?.count ?: 0} reportes similares)."
                        else -> "Señal recibida (${result.clusterCount ?: 0}/${result.minimumReports ?: 5} reportes similares). No se almacenó el texto."
                    }
                    _state.update { it.copy(submitting = false, message = message, isError = result.emergency == true) }
                    refresh()
                }
                .onFailure {
                    _state.update {
                        it.copy(submitting = false, isError = true, message = "No se pudo enviar la señal. Inténtalo más tarde.")
                    }
                }
        }
    }
}
