package ve.edu.unefa.corosaludia.ui.viewmodels

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import ve.edu.unefa.corosaludia.AppContainer
import ve.edu.unefa.corosaludia.data.DeliveryVerification

data class VerifyState(
    val manualCode: String = "",
    val checking: Boolean = false,
    val result: DeliveryVerification? = null,
    val error: String? = null,
)

/** Pantalla "Verificar": escanea o escribe el código del comprobante de entrega. */
class VerifyViewModel(private val c: AppContainer) : ViewModel() {
    private val _state = MutableStateFlow(VerifyState())
    val state: StateFlow<VerifyState> = _state.asStateFlow()

    fun onManualCode(t: String) = _state.update { it.copy(manualCode = t.uppercase().take(80)) }
    fun clearError() = _state.update { it.copy(error = null) }

    fun verify(raw: String = _state.value.manualCode) {
        if (raw.isBlank() || _state.value.checking) return
        viewModelScope.launch {
            _state.update { it.copy(checking = true, result = null, error = null) }
            c.repository.verifyDelivery(raw)
                .onSuccess { r -> _state.update { it.copy(checking = false, result = r) } }
                .onFailure { e -> _state.update { it.copy(checking = false, error = e.message) } }
        }
    }

    fun scanFailed(message: String) = _state.update { it.copy(error = message) }
}
