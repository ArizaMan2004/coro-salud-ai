# Reglas de negocio y matriz funcional

Detalle completo en `system_context.md` §6–§7. Implementación en `backend/api/ai/` y `backend/api/epidemic-alerts/`.

## 1. Seguridad clínica (inmutable)

| Regla | Implementación |
| --- | --- |
| Banderas rojas primero | `RedFlagAgent` (`api/ai/config/red-flags.js`) se evalúa antes del enrutador, RAG, LLM y cualquier escritura en BD |
| No diagnosticar | Patrón `DIAGNOSTICO` en la aduana Zod de salida (`api/ai/config/ethics.js`) |
| No recetar ni indicar dosis | Patrones `DOSIS`, `FRECUENCIA`, `INDICACION_FARMACO`, `SUSPENDER_TRATAMIENTO`; si el ciudadano pide un medicamento se le explica que no se puede |
| Respuesta bloqueada | Se intenta la versión local extractiva; si también falla, respuesta segura de respaldo. Se registra en `dispatch_logs` |
| Descargo ético | Campo `disclaimer` obligatorio (literal) en el 100 % de las respuestas |
| Derivación | Hospital Universitario Dr. Alfredo Van Grieken + 911 y 171 + centro con emergencia más cercano |
| Solo protocolos con fuente | El RAG solo usa documentos indexados con `source`; sin fragmentos sobre el umbral no se inventa |

## 2. Radar epidemiológico

- **Umbral:** ≥ 5 reportes con similitud ≥ 0,82, radio ≤ 500 m, ventana ≤ 24 h (variables `RADAR_*`).
- **Agrupación:** se compara cada reporte nuevo con sus vecinos geográficos de la ventana; si ya existe una alerta abierta de la misma categoría a ≤ 500 m, se actualiza en vez de duplicarse.
- **Severidad:** `PREVENTIVA` (5–9 reportes) · `ALTA` (≥ 10).
- **Gestión:** el epidemiólogo cambia el estado (`ACTIVA → EN_SEGUIMIENTO → CERRADA/DESCARTADA`) con nota; queda en `history`.
- **Emisión:** Socket.IO `epidemic:alert` / `epidemic:alert:updated` (+ `/radar` `epidemiological-alert` por compatibilidad).
- **Alertas preventivas:** requieren validación humana antes de comunicarse como brote confirmado.

## 3. Roles y permisos (RBAC)

| Rol | Puede |
| --- | --- |
| Ciudadano (anónimo) | Orientador, mapa, insumos, reportes anónimos, alertas activas y estadísticas |
| `coordinador_ambulatorio` | Actualizar datos, guardias e inventario **solo de su centro** |
| `epidemiologo` | Gestionar alertas, ver detalle de reportes agrupados, indexar protocolos |
| `admin` | Todo lo anterior + usuarios, centros y catálogo de insumos |

## 4. Datos y calidad

- Centros y protocolos actuales son **de demostración** (`isDemoData` / `isDemo`): coordenadas aproximadas y horarios sin verificar.
- Un centro sin actualizar en > 24 h se marca `possiblyOutdated` y el orientador sugiere confirmar por teléfono.
- El estado del inventario lo calcula el servidor; lotes vencidos cuentan como agotados.
- Zona horaria: Venezuela (UTC−4) para horarios y guardias.

## 5. Privacidad

- Ciudadanos sin cuenta; no se guarda IP ni identificador de dispositivo.
- El texto del orientador y de los reportes **no se persiste**. De los reportes solo quedan conceptos clínicos, vector, categoría y ubicación redondeada (~100 m). A los 7 días se archivan (`status=false`) y se les quitan vector y conceptos; nunca se borran físicamente.
- `dispatchLogs` guarda solo metadatos (intención, agentes, latencia, bloqueos, tokens y costo de IA) y se archiva a los 90 días.
- Todo registro tiene `status: Boolean`: dar de baja es `status=false` (borrado lógico).
- El orientador responde "Sin datos verificados" si ningún protocolo alcanza el puntaje RAG de 0,75.

## 6. Avisos a comités de salud (conector MCP, OE5)

- **Automáticos:** alerta nueva del radar (`ALERTA_CREADA`), alerta que escala a ALTA (`ALERTA_ESCALADA`), jornada programada (`JORNADA_PROGRAMADA`) y suspendida (`JORNADA_CANCELADA`).
- **Destinatarios:** comités activos que cubren alguna parroquia afectada y están suscritos a ese tipo de aviso.
- **Idempotencia:** un evento no se envía dos veces al mismo contacto de un comité.
- **Contenido:** solo datos agregados (categoría, parroquia, conteos, fechas, recomendaciones). Nunca textos de ciudadanos. Los avisos manuales y las descripciones de jornadas pasan la aduana ética.
- **Entrega:** `NOTIFY_DELIVERY=simulado` (por defecto) registra sin enviar; `real` usa Telegram, correo o webhook firmado. Un canal sin configurar deja el aviso `FALLIDO` y reintentable.
- **Permisos:** comités los gestiona administración (epidemiología los ve enmascarados); jornadas: epidemiología, administración y coordinadores (solo su centro).
- **Horarios:** los formularios interpretan fechas y horas en hora de Venezuela (UTC−4).

## 7. Comprobantes de entrega de insumos (QR)

- Al entregar un insumo, el centro registra la entrega: se descuenta del inventario y se emite un comprobante con código QR.
- El comprobante **no guarda datos de la persona**: solo insumo, cantidad, centro y fecha.
- Cualquiera puede verificarlo (app móvil, página `/verificar` o cámara del teléfono). Se cuentan las verificaciones.
- Un comprobante emitido por error se **anula** con motivo; la existencia vuelve al inventario y la verificación lo muestra como anulado.
- Solo el coordinador del centro (o administración) registra o anula entregas de ese centro.
