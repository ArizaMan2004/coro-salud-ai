package ve.edu.unefa.corosaludia.data

import java.util.concurrent.TimeUnit
import okhttp3.OkHttpClient
import okhttp3.logging.HttpLoggingInterceptor
import retrofit2.Retrofit
import retrofit2.converter.gson.GsonConverterFactory
import retrofit2.http.Body
import retrofit2.http.GET
import retrofit2.http.POST
import retrofit2.http.Path
import retrofit2.http.Query

/** Rutas públicas de la API que usa la app ciudadana (no requieren sesión). */
interface CoroApi {
    @GET("api/ambulatories/nearest")
    suspend fun nearest(
        @Query("lat") lat: Double,
        @Query("lng") lng: Double,
        @Query("specialty") specialty: String? = null,
        @Query("limit") limit: Int = 5,
    ): ApiResponse<List<Ambulatory>>

    @GET("api/ambulatories/supplies/availability")
    suspend fun availability(
        @Query("q") query: String,
        @Query("lat") lat: Double?,
        @Query("lng") lng: Double?,
        @Query("maxDistance") maxDistance: Int = 30000,
        @Query("limit") limit: Int = 10,
    ): AvailabilityResponse

    @POST("api/ai/dispatch")
    suspend fun dispatch(@Body body: DispatchRequest): ApiResponse<DispatchResponse>

    @GET("api/campaigns")
    suspend fun campaigns(@Query("parish") parish: String? = null, @Query("limit") limit: Int = 30): ApiResponse<List<Campaign>>

    @GET("api/epidemic-alerts")
    suspend fun alerts(@Query("limit") limit: Int = 20): ApiResponse<List<EpidemicAlert>>

    @GET("api/epidemic-alerts/stats")
    suspend fun radarStats(): ApiResponse<RadarStats>

    @POST("api/epidemic-alerts/reports")
    suspend fun report(@Body body: ReportRequest): ApiResponse<ReportResponse>

    @GET("api/deliveries/verify/{code}")
    suspend fun verifyDelivery(@Path("code") code: String): ApiResponse<DeliveryVerification>

    companion object {
        /** baseUrl termina en "/" (p. ej. http://10.0.2.2:18504/). */
        fun create(baseUrl: String, debug: Boolean): CoroApi {
            val client = OkHttpClient.Builder()
                .apply {
                    if (debug) addInterceptor(HttpLoggingInterceptor().apply { level = HttpLoggingInterceptor.Level.BASIC })
                }
                .connectTimeout(15, TimeUnit.SECONDS)
                .readTimeout(30, TimeUnit.SECONDS)
                .build()
            return Retrofit.Builder()
                .baseUrl(baseUrl)
                .client(client)
                .addConverterFactory(GsonConverterFactory.create())
                .build()
                .create(CoroApi::class.java)
        }
    }
}
