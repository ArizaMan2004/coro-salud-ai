package ve.gob.falcon.corosalud

import android.app.Application
import ve.gob.falcon.corosalud.data.CoroApi
import ve.gob.falcon.corosalud.data.CoroRepository
import ve.gob.falcon.corosalud.data.LocationProvider

/** Contenedor de dependencias simple (sin frameworks de inyección). */
class AppContainer(app: Application) {
    val api: CoroApi = CoroApi.create(BuildConfig.API_BASE_URL, BuildConfig.DEBUG)
    val repository = CoroRepository(api)
    val location = LocationProvider(app)
}

class CoroSaludApp : Application() {
    lateinit var container: AppContainer
        private set

    override fun onCreate() {
        super.onCreate()
        container = AppContainer(this)
    }
}
