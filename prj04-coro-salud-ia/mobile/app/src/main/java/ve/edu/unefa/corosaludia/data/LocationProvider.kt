package ve.edu.unefa.corosaludia.data

import android.Manifest
import android.annotation.SuppressLint
import android.content.Context
import android.content.pm.PackageManager
import androidx.core.content.ContextCompat
import com.google.android.gms.location.LocationServices
import com.google.android.gms.location.Priority
import com.google.android.gms.tasks.CancellationTokenSource
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.tasks.await

/** De dónde salió la ubicación que usamos. */
enum class LocationSource { GPS, CORO_CENTER }

data class UserLocation(val point: LatLng, val source: LocationSource, val note: String? = null)

/** Área de servicio Coro – La Vela (igual que el backend). */
object ServiceArea {
    val CORO_CENTER = LatLng(11.4045, -69.6734)

    fun contains(p: LatLng) = p.lat in 11.35..11.50 && p.lng in -69.75..-69.52
}

/**
 * Ubicación de la persona por GPS (Fused Location). Si no da permiso o está fuera
 * de Coro – La Vela, se usa el centro de Coro y se explica por qué.
 * La ubicación nunca se guarda: solo se envía a la API cuando hace falta.
 */
class LocationProvider(private val context: Context) {
    private val client = LocationServices.getFusedLocationProviderClient(context)
    private val _current = MutableStateFlow<UserLocation?>(null)
    val current: StateFlow<UserLocation?> = _current.asStateFlow()

    fun hasPermission(): Boolean =
        ContextCompat.checkSelfPermission(context, Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED ||
            ContextCompat.checkSelfPermission(context, Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED

    @SuppressLint("MissingPermission")
    suspend fun refresh(): UserLocation {
        val result = if (!hasPermission()) {
            UserLocation(ServiceArea.CORO_CENTER, LocationSource.CORO_CENTER, "Sin permiso de ubicación: mostramos resultados desde el centro de Coro.")
        } else {
            val location = runCatching {
                client.getCurrentLocation(Priority.PRIORITY_BALANCED_POWER_ACCURACY, CancellationTokenSource().token).await()
            }.getOrNull()
            when {
                location == null -> UserLocation(ServiceArea.CORO_CENTER, LocationSource.CORO_CENTER, "No pudimos obtener tu ubicación: mostramos resultados desde el centro de Coro.")
                !ServiceArea.contains(LatLng(location.latitude, location.longitude)) ->
                    UserLocation(ServiceArea.CORO_CENTER, LocationSource.CORO_CENTER, "Estás fuera de Coro – La Vela: mostramos resultados desde el centro de Coro.")
                else -> UserLocation(LatLng(location.latitude, location.longitude), LocationSource.GPS)
            }
        }
        _current.value = result
        return result
    }

    /** Ubicación real del GPS (para reportes); null si no es del GPS. */
    fun gpsPointOrNull(): LatLng? = _current.value?.takeIf { it.source == LocationSource.GPS }?.point
}
