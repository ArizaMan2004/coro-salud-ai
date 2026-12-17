# Modelo de datos · Coro Salud IA

Base `db_prj04_coro_salud` (MongoDB + Mongoose 9). Reglas comunes a **todas** las colecciones:

- `status: Boolean` (default `true`, indexado): borrado lógico. Nunca se usa `deleteOne`, `deleteMany` ni `findByIdAndDelete` (lo verifica `backend/tests/policies.test.js`).
- `timestamps: true` (`createdAt`, `updatedAt`).
- Nombres de campo en inglés camelCase y colección en plural.
- Los estados de negocio tienen nombre propio (`<entidad>State`) para no confundirse con `status`. Sus valores (`ACTIVA`, `DISPONIBLE`…) están en español porque son datos que ve la población.

| Colección | Modelo (archivo) | Campos principales | Índices |
|---|---|---|---|
| `users` | `api/users/user.model.js` | fullName, email (único), passwordHash (bcrypt, `select:false`), role (`coordinador_ambulatorio` \| `epidemiologo` \| `admin`), ambulatoryId, lastLoginAt | email único, status |
| `ambulatories` | `api/ambulatories/ambulatory.model.js` | code (único), name, type, municipality, parish, address, location (GeoJSON Point), phone, services[], openingHours[], guards[{specialty, startsAt, endsAt, **guardState**, notes, status}], isDemoData, lastReportedAt, updatedBy | location `2dsphere`, parish+type, status |
| `supplies` | `api/ambulatories/supply.model.js` | code (único), name, aliases[], category, presentation, requiresPrescription | texto (name, aliases), status |
| `supplyStocks` | `api/ambulatories/supply.model.js` | ambulatoryId, supplyId, quantity, lowStockThreshold, **stockState** (`DISPONIBLE` \| `BAJO` \| `AGOTADO`, lo calcula el servidor), expiresAt, reportedAt, reportedBy | ambulatoryId+supplyId único, supplyId+stockState |
| `protocolDocuments` | `api/ai/protocol.model.js` | title, source, category, version, publishedAt, filePath, isDemo, **documentState** (`PROCESANDO` \| `INDEXADO` \| `ERROR` \| `RETIRADO`), chunkCount, embeddingModel, uploadedBy | status |
| `protocolChunks` | `api/ai/protocol.model.js` | documentId, chunkIndex, text, embedding[512], embeddingModel, category, containsRedFlags | documentId, category, status |
| `communityReports` | `api/epidemic-alerts/epidemic.models.js` | symptomCategory, concepts[], embedding[], embeddingModel, location (redondeada ~100 m), parish, ageRange, affectedCount, source, clusterId. **Sin texto del ciudadano.** | location `2dsphere`, symptomCategory+createdAt, status |
| `epidemicAlerts` | `api/epidemic-alerts/epidemic.models.js` | symptomCategory, centroid, radiusMeters, reportIds[], reportCount, affectedEstimate, avgSimilarity, topConcepts[], parish, severity, **alertState** (`ACTIVA` \| `EN_SEGUIMIENTO` \| `CERRADA` \| `DESCARTADA`), windowStart, windowEnd, handledBy, history[{alertState, note, by, at}] | centroid `2dsphere`, alertState+symptomCategory, status |
| `campaigns` | `api/campaigns/campaign.model.js` | type, title, description, ambulatoryId, place, parishes[], startsAt, endsAt, targetGroup, relatedAlertId, **campaignState** (`PROGRAMADA` \| `EN_CURSO` \| `FINALIZADA` \| `CANCELADA`), notifiedAt, createdBy, isDemoData | parishes+startsAt, campaignState+endsAt, status |
| `committees` | `api/committees/committee.model.js` | name, parishes[], contacts[{channel, target, label}], subscriptions[], isDemoData | parishes+status |
| `notifications` | `api/notifications/notification.model.js` | kind, event, refId, committeeId, committeeName, parishes[], channel, contactIndex, targetMasked, title, message, **notificationState** (`PENDIENTE` \| `ENVIADO` \| `SIMULADO` \| `FALLIDO`), attempts, lastError, sentAt, createdBy | event+refId+committeeId+contactIndex único, notificationState+createdAt, status |
| `deliveries` | `api/deliveries/delivery.model.js` | code (único, 12 caracteres), ambulatoryId, supplyId, quantity, notes, **deliveryState** (`VALIDA` \| `ANULADA`), voidReason, deliveredAt, deliveredBy, verifications, lastVerifiedAt. **Sin datos de quien recibe.** | code único, ambulatoryId, status |
| `dispatchLogs` | `api/ai/dispatchLog.model.js` | intent, agents[], mode, redFlagIds[], chunkIds[], hadLocation, blockedByEthics, ethicsViolations[], llmError, latencyMs, inputTokens, outputTokens, costUsd. **Sin texto de la consulta.** | status |

## Retención (sin borrado físico)

`backend/cronjobs/retention.cron.js` corre al arrancar y cada 24 h:

| Colección | A los | Acción |
|---|---|---|
| `communityReports` | 7 días | `status=false` y se quitan `embedding` y `concepts` (solo quedan agregados) |
| `notifications` | 180 días | `status=false` |
| `dispatchLogs` | 90 días | `status=false` |

## Bajas lógicas expuestas por la API

- `DELETE /api/committees/:id` → `status=false` (deja de recibir avisos).
- `PATCH /api/users/:id { status: false }` → el usuario no puede iniciar sesión.
- `DELETE /api/ai/protocols/:id` → `documentState=RETIRADO`, `status=false` en documento y fragmentos.
- `PATCH /api/deliveries/:id/void` → `deliveryState=ANULADA` (repone el inventario).
