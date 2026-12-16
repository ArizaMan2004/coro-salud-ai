package ve.gob.falcon.corosalud.services

import ve.gob.falcon.corosalud.models.OrientationRequest
import ve.gob.falcon.corosalud.models.ReportInput

/**
 * Punto único de acceso a datos: las pantallas hablan con el ViewModel y el
 * ViewModel con este repositorio, nunca con Retrofit directamente.
 */
class CoroRepository(private val service: ApiService = ApiClient.service) {

    suspend fun facilities(parish: String? = null, type: String? = null, onCall: Boolean? = null, q: String? = null) =
        service.facilities(parish, type, onCall, q)

    suspend fun facility(id: String) = service.facility(id)

    suspend fun supplies(category: String? = null, status: String? = null, q: String? = null) =
        service.supplies(category, status, q)

    suspend fun verify(code: String) = service.verify(code)

    suspend fun summary() = service.summary()

    suspend fun orient(text: String) = service.orient(OrientationRequest(text))

    suspend fun safety() = service.safety()

    suspend fun report(input: ReportInput) = service.report(input)

    suspend fun stats() = service.stats()
}
