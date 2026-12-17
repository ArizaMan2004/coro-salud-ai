package ve.edu.unefa.corosaludia.ui.viewmodels

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import ve.edu.unefa.corosaludia.AppContainer
import ve.edu.unefa.corosaludia.data.DispatchResponse

sealed interface ChatTurn {
    val id: Int

    data class User(override val id: Int, val text: String) : ChatTurn
    data class Bot(override val id: Int, val response: DispatchResponse) : ChatTurn
    data class Failure(override val id: Int, val text: String) : ChatTurn
}

data class GuideState(val turns: List<ChatTurn> = emptyList(), val draft: String = "", val sending: Boolean = false)

/** Pantalla "Orientar": chat con el motor multi-agente (/api/ai/dispatch). */
class GuideViewModel(private val c: AppContainer) : ViewModel() {
    private val _state = MutableStateFlow(GuideState())
    val state: StateFlow<GuideState> = _state.asStateFlow()
    private var nextId = 1

    fun onDraft(text: String) = _state.update { it.copy(draft = text.take(1000)) }

    fun send(text: String = _state.value.draft) {
        val message = text.trim()
        if (message.length < 2 || _state.value.sending) return
        _state.update { it.copy(turns = it.turns + ChatTurn.User(nextId++, message), draft = "", sending = true) }
        viewModelScope.launch {
            // Se usa la ubicación ya conocida; si no hay, se intenta obtener (o centro de Coro).
            val location = c.location.current.value ?: c.location.refresh()
            c.repository.orient(message, location.point)
                .onSuccess { r -> _state.update { it.copy(turns = it.turns + ChatTurn.Bot(nextId++, r), sending = false) } }
                .onFailure { e -> _state.update { it.copy(turns = it.turns + ChatTurn.Failure(nextId++, e.message ?: "Error"), sending = false) } }
        }
    }
}
