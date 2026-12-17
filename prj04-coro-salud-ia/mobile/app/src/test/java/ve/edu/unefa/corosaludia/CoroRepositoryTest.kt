package ve.edu.unefa.corosaludia

import kotlinx.coroutines.test.runTest
import okhttp3.mockwebserver.MockResponse
import okhttp3.mockwebserver.MockWebServer
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import ve.edu.unefa.corosaludia.data.AppError
import ve.edu.unefa.corosaludia.data.CoroApi
import ve.edu.unefa.corosaludia.data.CoroRepository
import ve.edu.unefa.corosaludia.data.DeliveryCodes
import ve.edu.unefa.corosaludia.data.LatLng
import ve.edu.unefa.corosaludia.data.Labels
import ve.edu.unefa.corosaludia.data.ServiceArea

/** Pruebas de la capa de datos contra un servidor HTTP simulado (sin emulador). */
class CoroRepositoryTest {
    private lateinit var server: MockWebServer
    private lateinit var repo: CoroRepository

    @Before
    fun setUp() {
        server = MockWebServer()
        server.start()
        repo = CoroRepository(CoroApi.create(server.url("/").toString(), debug = false))
    }

    @After
    fun tearDown() = server.shutdown()

    @Test
    fun nearestOpen_parsesCentersAndSendsLocation() = runTest {
        server.enqueue(
            MockResponse().setBody(
                """{"ok":true,"count":1,"data":[{"id":"a1","code":"CDI-CORO","name":"CDI Coro","type":"CDI","parish":"SAN_ANTONIO",
                "location":{"lat":11.4048,"lng":-69.6795},"services":["EMERGENCIA"],"openNow":true,
                "activeGuards":[{"id":"g1","specialty":"EMERGENCIA","startsAt":"2026-12-16T04:00:00.000Z","endsAt":"2026-12-17T04:00:00.000Z"}],
                "possiblyOutdated":false,"isDemoData":true,"distanceMeters":420.5}]}""",
            ),
        )
        val result = repo.nearestOpen(LatLng(11.408, -69.68), "EMERGENCIA").getOrThrow()
        assertEquals(1, result.size)
        assertEquals("CDI Coro", result[0].name)
        assertEquals("EMERGENCIA", result[0].activeGuards!![0].specialty)
        val path = server.takeRequest().path!!
        assertTrue(path, path.startsWith("/api/ambulatories/nearest?lat=11.408&lng=-69.68&specialty=EMERGENCIA"))
    }

    @Test
    fun apiError_isTranslatedToReadableMessage() = runTest {
        server.enqueue(
            MockResponse().setResponseCode(400).setBody(
                """{"ok":false,"message":"Algunos datos enviados no son válidos.","code":"SOLICITUD_INVALIDA",
                "details":[{"field":"lat","message":"La ubicación está fuera del área de servicio (Coro – La Vela)."}]}""",
            ),
        )
        val error = repo.nearestOpen(LatLng(10.0, -66.0), null).exceptionOrNull() as AppError
        assertEquals("Algunos datos enviados no son válidos.", error.title)
        assertTrue(error.suggestion!!.contains("fuera del área de servicio"))
    }

    @Test
    fun networkFailure_givesOfflineMessage() = runTest {
        server.shutdown()
        val error = repo.campaigns(null).exceptionOrNull() as AppError
        assertTrue(error.title.contains("No hay conexión"))
        assertTrue(error.suggestion!!.contains("911"))
    }

    @Test
    fun orient_parsesEmergency() = runTest {
        server.enqueue(
            MockResponse().setBody(
                """{"ok":true,"data":{"intent":"EMERGENCIA","message":"Acude AHORA a la emergencia","redFlag":true,
                "redFlags":[{"id":"DOLOR_TORACICO","label":"Dolor u opresión en el pecho"}],"recommendedCenters":[],"supplies":[],
                "sources":[],"needsLocation":false,"alert":null,"disclaimer":"Esta información es orientativa","mode":"local","latencyMs":5}}""",
            ),
        )
        val r = repo.orient("me duele el pecho", ServiceArea.CORO_CENTER).getOrThrow()
        assertTrue(r.redFlag)
        assertEquals("DOLOR_TORACICO", r.redFlags!![0].id)
        val body = server.takeRequest().body.readUtf8()
        assertTrue(body, body.contains("\"message\":\"me duele el pecho\""))
    }

    @Test
    fun verifyDelivery_rejectsInvalidCodeWithoutCallingServer() = runTest {
        val error = repo.verifyDelivery("hola").exceptionOrNull() as AppError
        assertTrue(error.title.contains("no es un comprobante"))
        assertEquals(0, server.requestCount)
    }

    @Test
    fun verifyDelivery_sendsParsedCode() = runTest {
        server.enqueue(
            MockResponse().setBody(
                """{"ok":true,"data":{"valid":true,"message":"Comprobante válido","delivery":{"deliveryState":"VALIDA",
                "supply":{"id":"s1","name":"Sales de rehidratación oral"},"quantity":3,"center":{"id":"c1","name":"Ambulatorio Santa Ana"},
                "deliveredAt":"2026-12-16T22:00:00.000Z"}}}""",
            ),
        )
        val r = repo.verifyDelivery("https://coro-salud-ia.atd-latam.com/verificar/ABCDEFGHJK23").getOrThrow()
        assertTrue(r.valid)
        assertEquals(3, r.delivery!!.quantity)
        assertEquals("/api/deliveries/verify/ABCDEFGHJK23", server.takeRequest().path)
    }

    @Test
    fun deliveryCodes_parseVariants() {
        assertEquals("ABCDEFGHJK23", DeliveryCodes.parse("coro-ent-abcdefghjk23"))
        assertEquals("ABCDEFGHJK23", DeliveryCodes.parse(" ABCDEFGHJK23 "))
        assertNull(DeliveryCodes.parse("ABCDEFGHJK2O")) // la O no es válida
        assertNull(DeliveryCodes.parse(null))
    }

    @Test
    fun serviceArea_and_labels() {
        assertTrue(ServiceArea.contains(ServiceArea.CORO_CENTER))
        assertTrue(!ServiceArea.contains(LatLng(10.49, -66.88))) // Caracas
        assertEquals("1.2 km", Labels.distance(1234.0))
        assertEquals("420 m", Labels.distance(420.5))
        assertTrue(Labels.time("2026-12-16T12:00:00.000Z").startsWith("8:00"))
    }
}
