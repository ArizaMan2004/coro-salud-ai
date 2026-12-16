package ve.gob.falcon.corosalud.services

import retrofit2.http.Body
import retrofit2.http.GET
import retrofit2.http.POST
import retrofit2.http.Path
import retrofit2.http.Query
import ve.gob.falcon.corosalud.models.CatalogSummary
import ve.gob.falcon.corosalud.models.Facility
import ve.gob.falcon.corosalud.models.FacilityDetail
import ve.gob.falcon.corosalud.models.OrientationRequest
import ve.gob.falcon.corosalud.models.OrientationResponse
import ve.gob.falcon.corosalud.models.RadarStats
import ve.gob.falcon.corosalud.models.ReportInput
import ve.gob.falcon.corosalud.models.ReportResult
import ve.gob.falcon.corosalud.models.SafetyInfo
import ve.gob.falcon.corosalud.models.Supply
import ve.gob.falcon.corosalud.models.SupplyVerification

interface ApiService {

    @GET("facilities")
    suspend fun facilities(
        @Query("parish") parish: String? = null,
        @Query("type") type: String? = null,
        @Query("onCall") onCall: Boolean? = null,
        @Query("q") q: String? = null,
    ): List<Facility>

    @GET("facilities/{id}")
    suspend fun facility(@Path("id") id: String): FacilityDetail

    @GET("supplies")
    suspend fun supplies(
        @Query("category") category: String? = null,
        @Query("status") status: String? = null,
        @Query("q") q: String? = null,
    ): List<Supply>

    @GET("supplies/verify")
    suspend fun verify(@Query("code") code: String): SupplyVerification

    @GET("catalog/summary")
    suspend fun summary(): CatalogSummary

    @POST("orientation")
    suspend fun orient(@Body request: OrientationRequest): OrientationResponse

    @GET("orientation/safety")
    suspend fun safety(): SafetyInfo

    @POST("reports")
    suspend fun report(@Body input: ReportInput): ReportResult

    @GET("reports/stats")
    suspend fun stats(): RadarStats
}
