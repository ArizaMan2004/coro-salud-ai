# Contratos de API — Coro Salud Pública IA

Base: `/api` · Validación: **Zod** en toda entrada (query, params, body) y en la salida del motor de IA.
Autenticación: `Authorization: Bearer <JWT>` (solo personal; los ciudadanos son anónimos).

## Formato de respuesta

```json
{ "ok": true, "data": { } }
```

Errores (siempre legibles, sin trazas internas):

```json
{
  "ok": false,
  "error": {
    "code": "SOLICITUD_INVALIDA",
    "message": "Algunos datos enviados no son válidos.",
    "suggestion": "Revisa los campos marcados y vuelve a intentarlo.",
    "details": [{ "field": "lat", "message": "La ubicación está fuera del área de servicio (Coro – La Vela)." }]
  }
}
```

Códigos: `SOLICITUD_INVALIDA` 400 · `NO_AUTENTICADO` / `CREDENCIALES_INVALIDAS` 401 · `SIN_PERMISOS` 403 ·
`NO_ENCONTRADO` / `RUTA_NO_ENCONTRADA` 404 · `CONFLICTO` / `DUPLICADO` 409 · `DEMASIADAS_PETICIONES` 429 · `ERROR_INTERNO` 500.

Coordenadas: en query/body se envían como `lat`/`lng`; en MongoDB se guardan como GeoJSON `[lng, lat]`.
Toda ubicación fuera de la caja Coro–La Vela (lat 11.35–11.50, lng −69.75 – −69.52) se rechaza.

---

## Salud

| Método | Ruta | Descripción |
| --- | --- | --- |
| GET | `/api/health` | Estado del servicio, base de datos y proveedor de IA |

## Autenticación y usuarios

| Método | Ruta | Acceso | Cuerpo / respuesta |
| --- | --- | --- | --- |
| POST | `/api/auth/login` | público (10 intentos / 15 min) | `{ email, password }` → `{ token, user }` |
| GET | `/api/auth/me` | autenticado | usuario de la sesión |
| GET | `/api/users` | admin | lista de usuarios |
| POST | `/api/users` | admin | `{ fullName, email, password, role, ambulatoryId? }` |
| PATCH | `/api/users/:id` | admin | `{ fullName?, role?, ambulatoryId?, isActive?, password? }` |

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
| PUT | `/:id/guards` | admin / coordinador del centro | `{ guards: [{ specialty, startsAt, endsAt, status?, notes? }] }` (≤72 h cada una) |
| PUT | `/:id/stock` | admin / coordinador del centro | `{ items: [{ supplyId, quantity, lowStockThreshold?, expiresAt? }] }` |
| POST | `/supplies` | admin | insumo nuevo en el catálogo |

Centro (respuesta): `id, code, name, type, parish, location {lat,lng}, services, openingHours, openNow, withinOpeningHours,
activeGuards[], lastReportedAt, possiblyOutdated (>24 h sin actualizar), isDemoData, distanceMeters?`.
El `status` del stock (`DISPONIBLE` / `BAJO` / `AGOTADO`) lo calcula el servidor.

## Motor multi-agente (`/api/ai`)

| Método | Ruta | Acceso | Descripción |
| --- | --- | --- | --- |
| POST | `/dispatch` | público (20 / min) | Orientador sanitario |
| GET | `/safety` | público | descargo, contactos de emergencia, banderas rojas, salidas prohibidas, regla del radar |
| GET | `/protocols` | público | protocolos indexados |
| GET | `/protocols/search` | público | `q`, `category` → fragmentos con similitud (depuración del RAG) |
| POST | `/protocols` | epidemiólogo / admin | JSON `{ title, source, category, version?, text }` o multipart (`file` .txt/.md + metadatos) |
| DELETE | `/protocols/:id` | epidemiólogo / admin | retira el protocolo del RAG |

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
  "supplies": [{ "supply": "...", "status": "DISPONIBLE", "requiresPrescription": false, "center": "...", "ambulatoryId": "...", "distanceMeters": 700 }],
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
| GET | `/` | público: solo `ACTIVA`/`EN_SEGUIMIENTO`; personal: todas + `reportIds` | `status`, `parish`, `symptomCategory`, `limit` |
| GET | `/:id` | epidemiólogo / admin | detalle con historial |
| PATCH | `/:id` | epidemiólogo / admin | `{ status: ACTIVA|EN_SEGUIMIENTO|CERRADA|DESCARTADA, note? }` |

`POST /reports` responde `201 { accepted: true, symptomCategory, parish, clusterSize, alert | null }`
o `200 { accepted: false, emergency: true, message }` si el texto contiene banderas rojas (no se guarda).

## Tiempo real (Socket.IO, `path: /socket.io`)

| Namespace | Evento | Cuándo | Payload |
| --- | --- | --- | --- |
| `/` | `epidemic:alert` | se crea una alerta | alerta pública (`id, symptomCategory, parish, centroid, radiusMeters, reportCount, severity, status, recommendation, disclaimer, ...`) |
| `/` | `epidemic:alert:updated` | crece o cambia de estado | igual |
| `/` | `supply:updated` | cambia un inventario | `{ ambulatoryId, supplyId, status, quantity, reportedAt }` |
| `/` | `ambulatory:updated` | cambian las guardias | `{ id, openNow, activeGuards }` |
| `/radar` | `epidemiological-alert` | compatibilidad con el frontend/móvil anteriores | alerta + `count, windowHours, similarityThreshold, issuedAt` |
| `/radar` | `radar-status` | al conectar | `{ connected, clients, timestamp }` |
