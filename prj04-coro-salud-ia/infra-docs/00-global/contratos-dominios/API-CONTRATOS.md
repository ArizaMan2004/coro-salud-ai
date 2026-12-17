# Contratos de API — Coro Salud IA (prj04 · puerto 18504)

Base: `/api` · Validación: **Zod** en toda entrada (query, params, body) y en la salida del motor de IA.
Autenticación: `Authorization: Bearer <JWT>` (solo personal; los ciudadanos son anónimos).

## Formato de respuesta

```json
{ "ok": true, "data": { } }
```

Errores (formato oficial `{ message, code }`, siempre legibles, sin trazas internas):

```json
{
  "ok": false,
  "message": "Algunos datos enviados no son válidos.",
  "code": "SOLICITUD_INVALIDA",
  "suggestion": "Revisa los campos marcados y vuelve a intentarlo.",
  "details": [{ "field": "lat", "message": "La ubicación está fuera del área de servicio (Coro – La Vela)." }]
}
```

Borrado: siempre lógico (`status: false`). Los estados de negocio se llaman `alertState`, `stockState`, `campaignState`, `deliveryState`, `guardState`, `documentState` y `notificationState`.

Códigos: `SOLICITUD_INVALIDA` 400 · `NO_AUTENTICADO` / `CREDENCIALES_INVALIDAS` 401 · `SIN_PERMISOS` 403 ·
`NO_ENCONTRADO` / `RUTA_NO_ENCONTRADA` 404 · `CONFLICTO` / `DUPLICADO` 409 · `DEMASIADAS_PETICIONES` 429 · `ERROR_INTERNO` 500.

Coordenadas: en query/body se envían como `lat`/`lng`; en MongoDB se guardan como GeoJSON `[lng, lat]`.
Toda ubicación fuera de la caja Coro–La Vela (lat 11.35–11.50, lng −69.75 – −69.52) se rechaza.

---

## Salud

| Método | Ruta | Descripción |
| --- | --- | --- |
| GET | `/api/health` | Estado del servicio, puerto (18504), base (`db_prj04_coro_salud`) y proveedor de IA; 503 si la base no responde |

## Archivos (`/api/uploads`)

| Método | Ruta | Acceso | Descripción |
| --- | --- | --- | --- |
| POST | `/api/uploads` | coordinador / admin | multipart `file` (JPG, PNG o WEBP, ≤ 2 MB) → `{ url, size, mimetype }` |
| GET | `/api/uploads` | coordinador / admin | últimas imágenes subidas |

## Autenticación y usuarios

| Método | Ruta | Acceso | Cuerpo / respuesta |
| --- | --- | --- | --- |
| POST | `/api/auth/login` | público (10 intentos / 15 min) | `{ email, password }` → `{ token, user }` |
| GET | `/api/auth/me` | autenticado | usuario de la sesión |
| GET | `/api/users` | admin | lista de usuarios |
| POST | `/api/users` | admin | `{ fullName, email, password, role, ambulatoryId? }` |
| PATCH | `/api/users/:id` | admin | `{ fullName?, role?, ambulatoryId?, status?, password? }` (`status:false` = baja lógica) |

Roles: `coordinador_ambulatorio` (solo su centro), `epidemiologo`, `admin`.

## Ambulatorios, guardias e insumos (`/api/ambulatories`)

| Método | Ruta | Acceso | Parámetros / cuerpo |
| --- | --- | --- | --- |
| GET | `/` | público | `lat`, `lng`, `maxDistance` (m, def. 10000), `specialty`, `parish`, `type`, `openNow`, `limit` |
| GET | `/nearest` | público | `lat`, `lng` (obligatorios), `specialty`, `limit` (≤10) → centros **abiertos** más cercanos |
| GET | `/:id` | público | detalle + `guards` (vigentes y futuras) + `stock` |
| GET | `/supplies` | público | catálogo de insumos |
| GET | `/supplies/availability` | público | `q` o `supplyId` o `category`, `lat`, `lng`, `includeOutOfStock`, `maxDistance`, `limit` |
| POST | `/` | admin | centro nuevo (`code`, `name`, `type`, `municipality`, `parish`, `location` GeoJSON, `services`, `openingHours`) |
| PATCH | `/:id` | admin / coordinador del centro | datos generales |
| PUT | `/:id/guards` | admin / coordinador del centro | `{ guards: [{ specialty, startsAt, endsAt, guardState?, notes? }] }` (≤72 h cada una) |
| PUT | `/:id/stock` | admin / coordinador del centro | `{ items: [{ supplyId, quantity, lowStockThreshold?, expiresAt? }] }` |
| POST | `/supplies` | admin | insumo nuevo en el catálogo |

Centro (respuesta): `id, code, name, type, parish, location {lat,lng}, services, openingHours, openNow, withinOpeningHours,
activeGuards[], lastReportedAt, possiblyOutdated (>24 h sin actualizar), isDemoData, distanceMeters?`.
El `stockState` (`DISPONIBLE` / `BAJO` / `AGOTADO`) lo calcula el servidor.

## Motor multi-agente (`/api/ai`)

| Método | Ruta | Acceso | Descripción |
| --- | --- | --- | --- |
| POST | `/dispatch` | público (20 / min) | Orientador sanitario |
| GET | `/safety` | público | descargo, contactos de emergencia, banderas rojas, salidas prohibidas, regla del radar |
| GET | `/protocols` | público | protocolos indexados |
| GET | `/protocols/search` | público | `q`, `category` → fragmentos con `score` (umbral oficial 0,75), `coverage` y `similarity` (depuración del RAG) |
| POST | `/protocols` | epidemiólogo / admin | JSON `{ title, source, category, version?, text }` o multipart (`file` .txt/.md + metadatos) |
| DELETE | `/protocols/:id` | epidemiólogo / admin | retiro lógico: `documentState=RETIRADO`, `status=false` |

`POST /api/ai/dispatch`

```json
{ "message": "tengo fiebre y dolor de cabeza", "location": { "lat": 11.408, "lng": -69.68 }, "intentHint": "ORIENTACION_SINTOMAS", "ageRange": "30-59" }
```

Respuesta (`data`), validada por la aduana Zod de salida:

```json
{
  "intent": "ORIENTACION_SINTOMAS | BUSCAR_CENTRO | BUSCAR_INSUMO | REPORTAR_SINTOMAS | EMERGENCIA | FUERA_DE_ALCANCE",
  "message": "texto para el ciudadano",
  "redFlag": false,
  "redFlags": [{ "id": "DOLOR_TORACICO", "label": "..." }],
  "recommendedCenters": [{ "ambulatoryId": "...", "name": "...", "type": "CDI", "distanceMeters": 420, "openNow": true, "activeGuards": ["EMERGENCIA"], "possiblyOutdated": false }],
  "supplies": [{ "supply": "...", "stockState": "DISPONIBLE", "requiresPrescription": false, "center": "...", "ambulatoryId": "...", "distanceMeters": 700 }],
  "sources": [{ "documentId": "...", "title": "...", "source": "...", "isDemo": true }],
  "needsLocation": false,
  "alert": null,
  "disclaimer": "Esta información es orientativa y no sustituye ...",
  "mode": "local | anthropic",
  "latencyMs": 12
}
```

## Radar epidemiológico (`/api/epidemic-alerts`)

| Método | Ruta | Acceso | Descripción |
| --- | --- | --- | --- |
| POST | `/reports` | público (10 / hora) | `{ text (10–600), location {lat,lng}, ageRange?, affectedCount? (1–20), source? }` |
| GET | `/stats` | público | totales 24 h por parroquia y categoría + regla del radar |
| GET | `/` | público: solo `ACTIVA`/`EN_SEGUIMIENTO`; personal: todas + `reportIds` | `alertState`, `parish`, `symptomCategory`, `limit` |
| GET | `/:id` | epidemiólogo / admin | detalle con historial |
| PATCH | `/:id` | epidemiólogo / admin | `{ alertState: ACTIVA|EN_SEGUIMIENTO|CERRADA|DESCARTADA, note? }` |

`POST /reports` responde `201 { accepted: true, symptomCategory, parish, clusterSize, alert | null }`
o `200 { accepted: false, emergency: true, message }` si el texto contiene banderas rojas (no se guarda).

## Jornadas preventivas (`/api/campaigns`)

| Método | Ruta | Acceso | Descripción |
| --- | --- | --- | --- |
| GET | `/` | público | Próximas jornadas (`parish`, `type`, `includePast`, `limit`) |
| GET | `/:id` | público | Detalle |
| POST | `/` | epidemiólogo / admin / coordinador (solo su centro) | `{ type, title, description?, ambulatoryId? \| place?, parishes[], startsAt, endsAt, targetGroup?, notify=true }` → `{ campaign, notifications }` |
| PATCH | `/:id` | ídem | Cambios o `campaignState`; pasar a `CANCELADA` avisa la suspensión |
| POST | `/:id/notify` | ídem | Avisa a los comités que aún no recibieron la jornada (idempotente) |

`notifications` = `{ committees, notifications, sent, simulated, failed }`. Título y descripción pasan la aduana ética.

## Comités y avisos (`/api/committees`, `/api/notifications`)

| Método | Ruta | Acceso | Descripción |
| --- | --- | --- | --- |
| GET | `/api/committees` | epidemiólogo (contactos enmascarados) / admin (completos) | Comités de salud |
| POST · PATCH · DELETE | `/api/committees[/:id]` | admin | `{ name, parishes[], contacts: [{ channel: TELEGRAM\|EMAIL\|WEBHOOK\|REGISTRO, target, label? }], subscriptions[], status }` · `DELETE` = baja lógica (`status:false`) |
| GET | `/api/notifications` | epidemiólogo / admin | Bandeja de salida (`notificationState`, `kind`, `limit`) + `delivery` y `totals` |
| POST | `/api/notifications/broadcast` | epidemiólogo / admin | `{ parishes[], title, message }` — aviso libre (aduana ética) |
| POST | `/api/notifications/:id/retry` | epidemiólogo / admin | Reintenta un aviso `FALLIDO` |

Webhooks salientes: `POST` JSON `{ kind, event, refId, parishes, title, message, sentAt }` con cabecera `X-Coro-Signature: sha256=<HMAC(WEBHOOK_SECRET, body)>`.

## Comprobantes QR de entrega (`/api/deliveries`)

| Método | Ruta | Acceso | Descripción |
| --- | --- | --- | --- |
| GET | `/verify/:code` | público (60 / 15 min) | Acepta el código, `CORO-ENT-<código>` o la URL del QR → `{ valid, message, delivery? }` (`delivery.deliveryState`: `VALIDA` \| `ANULADA`) |
| GET | `/ambulatory/:id` | coordinador del centro / admin | Entregas recientes con código, QR y nº de verificaciones |
| POST | `/ambulatory/:id` | coordinador del centro / admin | `{ supplyId, quantity, notes? }` → descuenta inventario y devuelve `{ code, qrPayload, ... }` (409 si no alcanza) |
| PATCH | `/:id/void` | coordinador del centro / admin | `{ reason, restock=true }` → anula y devuelve la existencia |

Código: 12 caracteres sin 0/O/1/I/L. QR: `<PUBLIC_BASE_URL>/verificar/<código>` (lo abre cualquier cámara o la app). Sin datos de la persona.

## Servidor MCP `coro-salud`

Ver `backend/microservices/mcp-connector/README.md` (10 herramientas + recurso `coro://reglas-seguridad`).

## Tiempo real (Socket.IO, `path: /socket.io`)

| Namespace | Evento | Cuándo | Payload |
| --- | --- | --- | --- |
| `/` | `epidemic:alert` | se crea una alerta | alerta pública (`id, symptomCategory, parish, centroid, radiusMeters, reportCount, severity, alertState, recommendation, disclaimer, ...`) |
| `/` | `epidemic:alert:updated` | crece o cambia de estado | igual |
| `/` | `supply:updated` | cambia un inventario | `{ ambulatoryId, supplyId, stockState, quantity, reportedAt }` |
| `/` | `ambulatory:updated` | cambian las guardias | `{ id, openNow, activeGuards }` |
| `/` | `campaign:updated` | se crea o cambia una jornada | `{ id, campaignState }` |
| `/` | `notifications:dispatched` | el conector envió avisos | `{ kind, event, refId, committees, notifications, sent, simulated, failed }` |
| `/radar` | `epidemiological-alert` | compatibilidad con el frontend/móvil anteriores | alerta + `count, windowHours, similarityThreshold, issuedAt` |
| `/radar` | `radar-status` | al conectar | `{ connected, clients, timestamp }` |
