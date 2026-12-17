package ve.edu.unefa.corosaludia.ui.viewmodels

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import ve.edu.unefa.corosaludia.AppContainer
import ve.edu.unefa.corosaludia.data.EpidemicAlert
import ve.edu.unefa.corosaludia.data.RadarStats
import ve.edu.unefa.corosaludia.data.ReportRequest
import ve.edu.unefa.corosaludia.data.ReportResponse

data class RadarState(
    val stats: RadarStats? = null,
    val alerts: List<EpidemicAlert> = emptyList(),
    val text: String = "",
    val ageRange: String = "NO_INDICA",
    val affected: Int = 1,
    val sending: Boolean = false,
    val result: ReportResponse? = null,
    val error: String? = null,
)

/** Pantalla "Radar": alertas abiertas, estadísticas 24 h y reporte comunitario anónimo. */
class RadarViewModel(private val c: AppContainer) : ViewModel() {
    private val _state = MutableStateFlow(RadarState())
    val state: StateFlow<RadarState> = _state.asStateFlow()
    private var polling: Job? = null

    /** Actualiza cada 30 s mientras la pantalla está visible. */
    fun startPolling() {
        if (polling?.isActive == true) return
        polling = viewModelScope.launch {
            while (isActive) {
                load()
                delay(30_000)
            }
        }
    }

    fun stopPolling() {
        polling?.cancel()
    }

    fun onText(t: String) = _state.update { it.copy(text = t.take(600)) }
    fun onAge(a: String) = _state.update { it.copy(ageRange = a) }
    fun onAffected(n: Int) = _state.update { it.copy(affected = n.coerceIn(1, 20)) }
    fun clearError() = _state.update { it.copy(error = null) }

    /** El reporte necesita la ubicación real del GPS (no el centro de Coro). */
    fun submit() {
        val s = _state.value
        if (s.text.trim().length < 10 || s.sending) return
        viewModelScope.launch {
            _state.update { it.copy(sending = true, result = null, error = null) }
            c.location.refresh()
            val point = c.location.gpsPointOrNull()
            if (point == null) {
                _state.update {
                    it.copy(sending = false, error = "Para reportar necesitamos tu ubicación real en Coro – La Vela. Activa el GPS y da permiso de ubicación.")
                }
                return@launch
            }
            c.repository.report(ReportRequest(s.text.trim(), point, s.ageRange, s.affected))
                .onSuccess { r ->
                    _state.update { it.copy(sending = false, result = r, text = if (r.accepted) "" else it.text) }
                    load()
                }
                .onFailure { e -> _state.update { it.copy(sending = false, error = e.message) } }
        }
    }

    private suspend fun load() {
        c.repository.radarStats().onSuccess { st -> _state.update { it.copy(stats = st) } }
        c.repository.alerts()
            .onSuccess { a -> _state.update { it.copy(alerts = a) } }
            .onFailure { e -> _state.update { it.copy(error = e.message) } }
    }
}
