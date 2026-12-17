package ve.edu.unefa.corosaludia.ui.viewmodels

import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.ViewModelProvider.AndroidViewModelFactory.Companion.APPLICATION_KEY
import androidx.lifecycle.viewmodel.initializer
import androidx.lifecycle.viewmodel.viewModelFactory
import ve.edu.unefa.corosaludia.AppContainer
import ve.edu.unefa.corosaludia.CoroSaludApp

/** Crea ViewModels con acceso al contenedor de la app. */
inline fun <reified VM : ViewModel> coroFactory(crossinline create: (AppContainer) -> VM): ViewModelProvider.Factory =
    viewModelFactory {
        initializer { create((this[APPLICATION_KEY] as CoroSaludApp).container) }
    }
