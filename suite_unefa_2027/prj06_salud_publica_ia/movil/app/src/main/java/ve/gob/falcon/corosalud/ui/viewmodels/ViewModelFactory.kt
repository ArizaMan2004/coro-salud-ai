package ve.gob.falcon.corosalud.ui.viewmodels

import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.ViewModelProvider.AndroidViewModelFactory.Companion.APPLICATION_KEY
import androidx.lifecycle.viewmodel.initializer
import androidx.lifecycle.viewmodel.viewModelFactory
import ve.gob.falcon.corosalud.AppContainer
import ve.gob.falcon.corosalud.CoroSaludApp

/** Crea ViewModels con acceso al contenedor de la app. */
inline fun <reified VM : ViewModel> coroFactory(crossinline create: (AppContainer) -> VM): ViewModelProvider.Factory =
    viewModelFactory {
        initializer { create((this[APPLICATION_KEY] as CoroSaludApp).container) }
    }
