# Contratos de API

Base: `/api` · Prefijo de recursos: `/api/v1` · Validación global con `class-validator` (whitelist, `forbidNonWhitelisted`).

## Salud y raíz

| Método | Ruta | Descripción |
| --- | --- | --- |
| GET | `/api/health` | Estado del servicio y de MongoDB |
| GET | `/api` | Índice de la API y endpoints disponibles |

## Catálogo (`/api/v1`)

| Método | Ruta | Parámetros | Respuesta |
| --- | --- | --- | --- |
| GET | `/facilities` | `parish`, `type`, `onCall`, `longitude`+`latitude`, `radiusMeters`, `q` | Lista de centros (máx. 100) |
| GET | `/facilities/:id` | ObjectId | `{ facility, supplies }` |
| GET | `/supplies` | `category`, `status`, `facilityId`, `q` | Lista de insumos (máx. 300) |
| GET | `/supplies/verify` | `code` (6–80, `[A-Za-z0-9-]`) | Datos de trazabilidad |
| GET | `/supplies/qr` | `code` | PNG `image/png` |
| GET | `/catalog/summary` | — | Totales y distribución |

## Orientación

| Método | Ruta | Cuerpo / query | Respuesta |
| --- | --- | --- | --- |
| POST | `/api/v1/orientation` | `{ "text": "1..1200 chars" }` | `{ emergency, blocked, response, disclaimer, sources, mode }` |
| GET | `/api/v1/orientation/safety` | — | `{ disclaimer, referralHospital, emergencyContacts, rules }` |
| GET | `/api/v1/protocols/search` | `q` (1..1200) | `ProtocolHit[]` (`title`, `topic`, `content`, `source`, `score`) |

## Reportes comunitarios

| Método | Ruta | Cuerpo | Respuesta |
| --- | --- | --- | --- |
| POST | `/api/v1/reports` | `{ symptomCategory, text (≤600), coordinates: [lon, lat], parish }` | `{ accepted, alert, clusterCount, minimumReports, disclaimer }` |
| GET | `/api/v1/reports/stats` | — | Totales 24 h, por parroquia y categoría, regla del radar |

### Categorías de síntomas

`respiratorio` · `gastrointestinal` · `febril` · `vectorial` · `otro`

### Parroquias

`Santa Ana` · `San Antonio` · `San Gabriel` · `Guzmán Guillermo` · `Municipio Colina`

## Tiempo real

- **Namespace:** `/radar`
- **Evento:** `epidemiological-alert`
- **Payload:** `{ id, parish, symptomCategory, count, radiusMeters, windowHours, similarityThreshold, issuedAt, recommendation, disclaimer }`
- **Evento de estado:** `radar-status` → `{ connected, clients, timestamp }`

## Errores

Formato uniforme (`HttpExceptionFilter`):

```json
{
  "statusCode": 400,
  "message": "Descripción legible",
  "path": "/api/v1/...",
  "timestamp": "ISO-8601",
  "requestId": "uuid"
}
```

Códigos usados: `400` validación, `404` recurso no encontrado, `500` error interno.
