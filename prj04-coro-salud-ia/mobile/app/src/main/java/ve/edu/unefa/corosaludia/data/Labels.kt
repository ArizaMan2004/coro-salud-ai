package ve.edu.unefa.corosaludia.data

import java.time.OffsetDateTime
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import java.util.Locale

/** Etiquetas en español de los enums de la API y formatos de fecha/distancia. */
object Labels {
    val specialty = mapOf(
        "MEDICINA_GENERAL" to "Medicina general",
        "PEDIATRIA" to "Pediatría",
        "GINECO_OBSTETRICIA" to "Gineco-obstetricia",
        "TRAUMATOLOGIA" to "Traumatología",
        "EMERGENCIA" to "Emergencia",
        "NEBULIZACION" to "Nebulización",
        "VACUNACION" to "Vacunación",
        "CONTROL_PRENATAL" to "Control prenatal",
        "ODONTOLOGIA" to "Odontología",
        "LABORATORIO" to "Laboratorio",
    )

    val parish = mapOf(
        "SANTA_ANA" to "Santa Ana",
        "SAN_ANTONIO" to "San Antonio",
        "SAN_GABRIEL" to "San Gabriel",
        "GUZMAN_GUILLERMO" to "Guzmán Guillermo",
        "LA_VELA_DE_CORO" to "La Vela de Coro",
    )

    val campaignType = mapOf(
        "VACUNACION" to "Vacunación",
        "CONTROL_PRENATAL" to "Control prenatal",
        "FUMIGACION" to "Fumigación",
        "DESPARASITACION" to "Desparasitación",
        "OTRA" to "Jornada de salud",
    )

    val symptom = mapOf(
        "FEBRIL" to "Febril",
        "GASTROINTESTINAL" to "Gastrointestinal",
        "RESPIRATORIO" to "Respiratorio",
        "ERUPTIVO" to "Eruptivo",
        "OTRO" to "Otro",
    )

    val stock = mapOf("DISPONIBLE" to "Disponible", "BAJO" to "Pocas unidades", "AGOTADO" to "Agotado")

    val ageRanges = listOf(
        "NO_INDICA" to "No indico",
        "0-4" to "0–4",
        "5-14" to "5–14",
        "15-29" to "15–29",
        "30-59" to "30–59",
        "60+" to "60+",
    )

    fun specialtyOf(code: String) = specialty[code] ?: code
    fun parishOf(code: String) = parish[code] ?: code
    fun parishes(codes: List<String>) = codes.joinToString(", ") { parishOf(it) }

    fun distance(meters: Double?): String = when {
        meters == null -> ""
        meters >= 1000 -> String.format(Locale.US, "%.1f km", meters / 1000)
        else -> "${meters.toInt()} m"
    }

    private val caracas: ZoneId = ZoneId.of("America/Caracas")
    private val es: Locale = Locale.forLanguageTag("es-VE")
    private val dateTimeFmt = DateTimeFormatter.ofPattern("EEE d MMM, h:mm a", es)
    private val timeFmt = DateTimeFormatter.ofPattern("h:mm a", es)

    /** "mié 18 dic, 8:00 a. m." en hora de Venezuela. */
    fun dateTime(iso: String?): String = format(iso, dateTimeFmt)

    fun time(iso: String?): String = format(iso, timeFmt)

    private fun format(iso: String?, fmt: DateTimeFormatter): String =
        iso?.let { runCatching { OffsetDateTime.parse(it).atZoneSameInstant(caracas).format(fmt) }.getOrNull() } ?: ""
}
