package ve.edu.unefa.corosaludia.data

import com.google.gson.Gson
import java.io.IOException
import kotlinx.coroutines.CancellationException
import retrofit2.HttpException

/** Error legible para mostrar en un Snackbar (Error_Handling_Human_UX_Skill). */
class AppError(val title: String, val suggestion: String? = null) : Exception(title) {
    val fullText: String get() = listOfNotNull(title, suggestion).joinToString(" ")
}

/**
 * Repositorio único de la app. Convierte cualquier falla de red o de la API
 * en un [AppError] con un mensaje en español y una sugerencia.
 */
class CoroRepository(private val api: CoroApi, private val gson: Gson = Gson()) {

    suspend fun nearestOpen(location: LatLng, specialty: String?): Result<List<Ambulatory>> =
        call { api.nearest(location.lat, location.lng, specialty).data.orEmpty() }

    suspend fun findSupply(query: String, location: LatLng?): Result<AvailabilityResponse> =
        call { api.availability(query, location?.lat, location?.lng) }

    suspend fun orient(message: String, location: LatLng?): Result<DispatchResponse> =
        call { api.dispatch(DispatchRequest(message, location)).data ?: throw AppError("Respuesta vacía del orientador.") }

    suspend fun campaigns(parish: String?): Result<List<Campaign>> = call { api.campaigns(parish).data.orEmpty() }

    suspend fun alerts(): Result<List<EpidemicAlert>> =
        call { api.alerts().data.orEmpty().filter { it.alertState == "ACTIVA" || it.alertState == "EN_SEGUIMIENTO" } }

    suspend fun radarStats(): Result<RadarStats> = call { api.radarStats().data ?: throw AppError("Sin estadísticas.") }

    suspend fun report(request: ReportRequest): Result<ReportResponse> =
        call { api.report(request).data ?: throw AppError("El reporte no fue aceptado.") }

    suspend fun verifyDelivery(raw: String): Result<DeliveryVerification> {
        val code = DeliveryCodes.parse(raw)
            ?: return Result.failure(AppError("Ese código no es un comprobante de Coro Salud.", "Escanea el QR impreso en el comprobante o escribe los 12 caracteres."))
        return call { api.verifyDelivery(code).data ?: throw AppError("Sin respuesta de verificación.") }
    }

    private suspend fun <T> call(block: suspend () -> T): Result<T> =
        try {
            Result.success(block())
        } catch (e: CancellationException) {
            throw e // nunca ocultar la cancelación de corrutinas
        } catch (e: AppError) {
            Result.failure(e)
        } catch (e: HttpException) {
            Result.failure(fromHttp(e))
        } catch (e: IOException) {
            Result.failure(
                AppError(
                    "No hay conexión con el servidor de Coro Salud.",
                    "Revisa tu conexión a internet. Si es una emergencia, llama al 911 o al 171.",
                ),
            )
        } catch (e: Exception) {
            Result.failure(AppError("Ocurrió un problema inesperado.", "Intenta de nuevo en unos minutos."))
        }

    private fun fromHttp(e: HttpException): AppError {
        val body = runCatching { e.response()?.errorBody()?.string() }.getOrNull()
        val detail = runCatching { gson.fromJson(body, ApiErrorBody::class.java) }.getOrNull()
        val details = detail?.details?.mapNotNull { it.message }?.joinToString(" · ")?.takeIf { it.isNotBlank() }
        return when {
            detail?.message != null -> AppError(detail.message, details ?: detail.suggestion)
            e.code() == 429 -> AppError("Has hecho muchas consultas seguidas.", "Espera un momento e inténtalo de nuevo.")
            e.code() >= 500 -> AppError("El servidor tuvo un problema.", "Intenta de nuevo en unos minutos.")
            else -> AppError("La solicitud no fue aceptada (${e.code()}).")
        }
    }
}

/** Códigos de comprobante: 12 caracteres sin 0/O/1/I/L (igual que el backend). */
object DeliveryCodes {
    private val pattern = Regex("""(?:VERIFICAR/|CORO-ENT-)?([A-HJ-NP-Z2-9]{12})/?$""")

    fun parse(raw: String?): String? {
        val text = raw?.trim()?.uppercase() ?: return null
        return pattern.find(text)?.groupValues?.get(1)
    }
}
