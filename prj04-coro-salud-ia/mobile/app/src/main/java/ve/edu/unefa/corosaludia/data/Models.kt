package ve.edu.unefa.corosaludia.data

/*
 * Modelos de la API de Coro Salud Pública IA (context/api_contracts.md).
 * Los campos opcionales son anulables porque Gson no respeta los valores por
 * defecto de Kotlin cuando el JSON no trae el campo.
 */

data class ApiResponse<T>(val ok: Boolean, val data: T?, val count: Int? = null)

/** Formato oficial de error de la API: { message, code } + ayudas para la persona. */
data class ApiErrorBody(
    val ok: Boolean,
    val message: String?,
    val code: String?,
    val suggestion: String?,
    val details: List<FieldError>?,
)

data class FieldError(val field: String?, val message: String?)

data class LatLng(val lat: Double, val lng: Double)

/* ───────── Centros ───────── */

data class ActiveGuard(val id: String, val specialty: String, val startsAt: String, val endsAt: String)

data class Ambulatory(
    val id: String,
    val code: String,
    val name: String,
    val type: String,
    val parish: String,
    val address: String?,
    val phone: String?,
    val location: LatLng,
    val services: List<String>?,
    val openNow: Boolean,
    val activeGuards: List<ActiveGuard>?,
    val possiblyOutdated: Boolean,
    val isDemoData: Boolean,
    val distanceMeters: Double?,
)

/* ───────── Insumos ───────── */

data class Supply(val id: String, val code: String, val name: String, val category: String, val requiresPrescription: Boolean)

data class AvailabilityResult(val supply: Supply, val stockState: String, val quantity: Int, val center: Ambulatory)

data class AvailabilityResponse(val ok: Boolean, val supplies: List<Supply>?, val results: List<AvailabilityResult>?)

/* ───────── Orientador ───────── */

data class DispatchRequest(val message: String, val location: LatLng?, val intentHint: String? = null)

data class RecommendedCenter(
    val ambulatoryId: String,
    val name: String,
    val type: String,
    val distanceMeters: Double?,
    val openNow: Boolean,
    val activeGuards: List<String>?,
)

data class Source(val documentId: String, val title: String, val source: String, val isDemo: Boolean)

data class RedFlag(val id: String, val label: String)

data class DispatchResponse(
    val intent: String,
    val message: String,
    val redFlag: Boolean,
    val redFlags: List<RedFlag>?,
    val recommendedCenters: List<RecommendedCenter>?,
    val sources: List<Source>?,
    val needsLocation: Boolean,
    val disclaimer: String,
)

/* ───────── Jornadas ───────── */

data class NamedRef(val id: String, val name: String)

data class Campaign(
    val id: String,
    val type: String,
    val title: String,
    val description: String?,
    val ambulatory: NamedRef?,
    val place: String?,
    val parishes: List<String>,
    val startsAt: String,
    val endsAt: String,
    val targetGroup: String?,
    val campaignState: String,
)

/* ───────── Radar ───────── */

data class EpidemicAlert(
    val id: String,
    val symptomCategory: String,
    val parish: String,
    val reportCount: Int,
    val radiusMeters: Int,
    val severity: String,
    val alertState: String,
    val recommendation: String,
    val updatedAt: String,
)

data class RadarRule(val minReports: Int, val minSimilarity: Double, val radiusMeters: Int, val windowHours: Int)

data class RadarStats(
    val total: Int,
    val byParish: Map<String, Int>?,
    val byCategory: Map<String, Int>?,
    val activeAlerts: Int,
    val rule: RadarRule,
)

data class ReportRequest(
    val text: String,
    val location: LatLng,
    val ageRange: String,
    val affectedCount: Int,
    val source: String = "MOVIL",
)

data class ReportResponse(
    val accepted: Boolean,
    val emergency: Boolean,
    val symptomCategory: String?,
    val alert: EpidemicAlert?,
    val message: String,
    val disclaimer: String,
)

/* ───────── Comprobantes QR ───────── */

data class DeliveryInfo(
    val deliveryState: String,
    val supply: NamedRef?,
    val quantity: Int,
    val center: NamedRef?,
    val deliveredAt: String,
    val voidReason: String?,
)

data class DeliveryVerification(val valid: Boolean, val message: String, val delivery: DeliveryInfo?)
