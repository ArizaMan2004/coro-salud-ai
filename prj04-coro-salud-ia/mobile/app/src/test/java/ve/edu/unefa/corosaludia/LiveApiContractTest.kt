package ve.edu.unefa.corosaludia

import kotlinx.coroutines.test.runTest
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Assume.assumeTrue
import org.junit.Before
import org.junit.Test
import ve.edu.unefa.corosaludia.data.CoroApi
import ve.edu.unefa.corosaludia.data.CoroRepository
import ve.edu.unefa.corosaludia.data.ServiceArea

/**
 * Contrato contra el backend REAL (no simulado): verifica que los modelos Kotlin
 * coinciden con el JSON que devuelve la API. Se salta si no se indica servidor:
 *
 *   ./gradlew testDebugUnitTest -PcoroApiUrl=http://localhost:18504/
 */
class LiveApiContractTest {
    private lateinit var repo: CoroRepository

    @Before
    fun setUp() {
        val url = System.getProperty("coroApiUrl").orEmpty()
        assumeTrue("Sin -PcoroApiUrl: prueba de contrato omitida", url.isNotBlank())
        repo = CoroRepository(CoroApi.create(url, debug = false))
    }

    @Test
    fun nearestOpen_returnsCentersWithDistance() = runTest {
        val centers = repo.nearestOpen(ServiceArea.CORO_CENTER, "EMERGENCIA").getOrThrow()
        assertTrue(centers.isNotEmpty())
        assertNotNull(centers[0].distanceMeters)
        assertTrue(centers.all { c -> c.activeGuards.orEmpty().any { it.specialty == "EMERGENCIA" } })
    }

    @Test
    fun supplySearch_campaigns_radar() = runTest {
        val supply = repo.findSupply("toxoide", ServiceArea.CORO_CENTER).getOrThrow()
        assertEquals("TOX-TT", supply.supplies!![0].code)
        assertTrue(supply.results!!.isNotEmpty())
        assertTrue(repo.campaigns(null).getOrThrow().any { it.type == "CONTROL_PRENATAL" })
        assertEquals(5, repo.radarStats().getOrThrow().rule.minReports)
        repo.alerts().getOrThrow() // debe parsear aunque esté vacío
    }

    @Test
    fun orientador_emergencyAndOrientation() = runTest {
        val emergency = repo.orient("me duele el pecho y el brazo izquierdo", ServiceArea.CORO_CENTER).getOrThrow()
        assertTrue(emergency.redFlag)
        assertEquals("EMERGENCIA", emergency.intent)
        val normal = repo.orient("tengo fiebre y dolor de cabeza", ServiceArea.CORO_CENTER).getOrThrow()
        assertFalse(normal.redFlag)
        assertTrue(normal.disclaimer.isNotBlank())
    }

    @Test
    fun verifyDelivery_unknownCodeIsInvalid() = runTest {
        val r = repo.verifyDelivery("ZZZZZZZZZZZZ").getOrThrow()
        assertFalse(r.valid)
    }

    /** Con -PcoroDeliveryCode=<código real> verifica un comprobante emitido desde la consola. */
    @Test
    fun verifyDelivery_realReceipt() = runTest {
        val code = System.getProperty("coroDeliveryCode").orEmpty()
        assumeTrue("Sin -PcoroDeliveryCode", code.isNotBlank())
        val r = repo.verifyDelivery("https://coro-salud-ia.atd-latam.com/verificar/$code").getOrThrow()
        assertTrue(r.message, r.valid)
        assertNotNull(r.delivery!!.supply?.name)
        assertNotNull(r.delivery!!.center?.name)
    }
}
