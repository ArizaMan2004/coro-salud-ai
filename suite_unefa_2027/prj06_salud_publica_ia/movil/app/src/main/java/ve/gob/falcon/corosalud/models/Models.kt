package ve.gob.falcon.corosalud.models

import com.google.gson.annotations.SerializedName

// ---------- Catálogo ----------

data class GeoPoint(
    val type: String = "Point",
    val coordinates: List<Double> = emptyList(),
)

data class OnCall(
    val active: Boolean = false,
    val schedule: String = "",
    val specialties: List<String> = emptyList(),
    val phone: String? = null,
)

data class Facility(
    @SerializedName("_id") val id: String = "",
    val name: String = "",
    val parish: String = "",
    val type: String = "",
    val address: String = "",
    val location: GeoPoint = GeoPoint(),
    val openingHours: List<String> = emptyList(),
    val activeOnCallSpecialties: List<String> = emptyList(),
    val onCall: OnCall = OnCall(),
    val services: List<String> = emptyList(),
    val emergencyCenter: Boolean = false,
    val dataQuality: String = "unverified",
    val locationPrecision: String = "approximate",
    val contact: String? = null,
    val phone: String? = null,
)

data class Supply(
    @SerializedName("_id") val id: String = "",
    val name: String = "",
    val category: String = "",
    val facilityId: String = "",
    val facilityName: String = "",
    val quantity: Int = 0,
    val unit: String = "",
    val status: String = "unknown",
    val traceCode: String = "",
    val lot: String = "",
    val expiresAt: String? = null,
)

data class FacilityDetail(
    val facility: Facility = Facility(),
    val supplies: List<Supply> = emptyList(),
)

data class SupplyVerification(
    val traceCode: String = "",
    val name: String = "",
    val category: String = "",
    val status: String = "unknown",
    val quantity: Int = 0,
    val unit: String = "",
    val lot: String = "",
    val expiresAt: String? = null,
    val facilityId: String = "",
    val facilityName: String = "",
    val lastCountedAt: String? = null,
    val updatedAt: String? = null,
    val qrPayload: String = "",
)

data class CatalogSummary(
    val facilities: Int = 0,
    val activeOnCall: Int = 0,
    val supplies: Int = 0,
    val availableSupplies: Int = 0,
    val protocols: Int = 0,
    val byParish: List<CountByParish> = emptyList(),
    val byType: List<CountByType> = emptyList(),
    val dataQualityNote: String = "",
)

data class CountByParish(val parish: String = "", val count: Int = 0)
data class CountByType(val type: String = "", val count: Int = 0)

// ---------- Orientación ----------

data class OrientationRequest(val text: String)

data class OrientationSource(val title: String = "", val source: String = "")

data class OrientationResponse(
    val emergency: Boolean = false,
    val blocked: Boolean? = null,
    val response: String = "",
    val disclaimer: String = "",
    val sources: List<OrientationSource>? = null,
    val facilityPriority: String? = null,
    val mode: String? = null,
)

data class SafetyInfo(
    val disclaimer: String = "",
    val referralHospital: String = "",
    val emergencyContacts: String = "",
    val rules: List<String> = emptyList(),
)

// ---------- Radar ----------

data class ReportInput(
    val symptomCategory: String,
    val text: String,
    val coordinates: List<Double>,
    val parish: String,
)

data class PublicAlert(
    val id: String = "",
    val parish: String = "",
    val symptomCategory: String = "",
    val count: Int = 0,
    val radiusMeters: Int = 0,
    val windowHours: Int = 0,
    val similarityThreshold: Double = 0.0,
    val issuedAt: String = "",
    val recommendation: String = "",
    val disclaimer: String = "",
)

data class ReportResult(
    val accepted: Boolean = false,
    val emergency: Boolean? = null,
    val response: String? = null,
    val disclaimer: String? = null,
    val alert: PublicAlert? = null,
    val clusterCount: Int? = null,
    val minimumReports: Int? = null,
)

data class RadarRule(
    val minimumReports: Int = 5,
    val similarityThreshold: Double = 0.82,
    val radiusMeters: Int = 500,
    val windowHours: Int = 24,
)

data class RadarStats(
    val windowHours: Int = 24,
    val totalReports: Int = 0,
    val byParish: List<CountByParish> = emptyList(),
    val byCategory: List<CountByCategory> = emptyList(),
    val radarRule: RadarRule = RadarRule(),
    val privacy: String = "",
    val disclaimer: String = "",
)

data class CountByCategory(val category: String = "", val count: Int = 0)
