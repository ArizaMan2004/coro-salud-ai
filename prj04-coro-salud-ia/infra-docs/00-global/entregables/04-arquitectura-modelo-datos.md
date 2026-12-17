# Arquitectura y modelo de datos

**Coro Salud IA** · `prj04-coro-salud-ia` · UNEFA Núcleo Falcón · Inteligencia Artificial (ESI-31153)
Grupo Coro Salud Pública IA · Versión 1.0 · 17 de diciembre de 2026

---

## 1. Vista general

```text
 Ciudadanía                      Personal de salud              Asistente de IA
 ┌───────────────┐ ┌──────────┐  ┌──────────────────┐           ┌──────────────┐
 │ Portal web    │ │ App      │  │ Consola de       │           │ Cliente MCP  │
 │ Angular 22    │ │ Android  │  │ centros (Angular)│           │ (stdio)      │
 └──────┬────────┘ └────┬─────┘  └────────┬─────────┘           └──────┬───────┘
        │ HTTPS REST + Socket.IO          │ JWT                         │
        ▼                                 ▼                              ▼
 ┌──────────────────────────────────────────────────────────┐  ┌──────────────────┐
 │ Nginx (coro-salud-ia.atd-latam.com, SSL)                 │  │ Servidor MCP     │
 └──────────────────────────┬───────────────────────────────┘  │ coro-salud       │
                            ▼                                   │ (10 herramientas)│
 ┌──────────────────────────────────────────────────────────┐  └────────┬─────────┘
 │ Backend Node.js 26 ESM · Express 5 · PM2 · puerto 18504   │◄──────────┘ REST
 │  api/index.js → health · auth · users · uploads ·         │
 │  ambulatories · ai · epidemic-alerts · campaigns ·        │
 │  committees · notifications · deliveries                  │
 │  Motor multi-agente + RAG · Radar · Conector de avisos     │──► Telegram / correo /
 │  cronjobs/retention (archivo lógico diario)               │    webhook (comités)
 └───────────────┬──────────────────────────┬───────────────┘
                 ▼                          ▼
        ┌──────────────────┐       ┌──────────────────────┐
        │ MongoDB          │       │ Claude (opcional)    │
        │ db_prj04_coro_   │       │ timeout, ≤ 2         │
        │ salud            │       │ reintentos, costo    │
        └──────────────────┘       └──────────────────────┘
```

El frontend se compila hacia `backend/public`, de modo que un solo proceso sirve la API, el portal y Socket.IO en el puerto 18504.

## 2. Capas del backend

| Carpeta | Responsabilidad |
|---|---|
| `app.js` → `bin/server.js` | Arranque: Express, Helmet, CORS, límites de peticiones, Socket.IO, archivos estáticos, tarea de retención |
| `api/index.js` | Enrutador central de los 11 módulos (`*.router.js`, `*.model.js`, `*.schema.js`, `*.service.js`) |
| `config/env.js` | Variables de entorno validadas con Zod; el arranque falla si falta una crítica |
| `databases/mongoDb/connection.js` | Conexión a `db_prj04_coro_salud` (o MongoDB en memoria para pruebas) |
| `middlewares/` | `auth.js` (JWT y roles), `error.js` (formato `{ message, code }`), `rateLimits.js` |
| `helpers/` | Errores legibles, validación Zod, geografía (área de servicio, parroquias), texto |
| `microservices/` | `mcp-connector/` (servidor MCP) y `notifications/` (canales de aviso) |
| `cronjobs/` | `retention.cron.js`: archivo lógico de reportes, avisos y bitácora |
| `seed/` | Carga inicial idempotente y versionada (centros, insumos, protocolos, comités, jornadas) |

## 3. Motor multi-agente del orientador

```text
 Mensaje ──► RedFlagAgent ──(bandera roja)──► Respuesta de emergencia (sin IA)
                 │ sin bandera
                 ▼
            RouterAgent (local; Claude opcional validado con Zod)
                 │ intención
   ┌─────────────┼───────────────┬────────────────┐
   ▼             ▼               ▼                ▼
 Triage       Locator          Supply           Report
 (RAG ≥0,75)  (centros)        (insumos)        (radar)
   │
   └─► Aduana Zod de salida: sin dosis, frecuencias, fármacos ni diagnósticos
          │ falla → versión local extractiva o mensaje seguro
          ▼
        Respuesta + fuentes + descargo  ──► dispatchLogs (sin texto; tokens y costo)
```

**RAG.** Los protocolos se dividen en fragmentos de hasta 1 200 caracteres y se vectorizan con *feature hashing* (512 dimensiones). El puntaje combina cobertura de la consulta y coseno: `0,6 · cobertura + 0,4 · min(1, coseno / 0,4)`; el umbral oficial es 0,75.

**Radar.** Cada reporte se compara con los de las últimas 24 h en 500 m (`$nearSphere`, índice `2dsphere`); con ≥ 5 reportes de similitud ≥ 0,82 se crea o actualiza una alerta, se emite `epidemic:alert` y se avisa a los comités.

## 4. Modelo de datos

Reglas comunes a las 13 colecciones: `status: Boolean` (default `true`, indexado) para el borrado lógico, `timestamps: true`, campos en inglés camelCase y colecciones en plural. Los estados de negocio se llaman `<entidad>State`.

| Colección | Campos principales | Relaciones | Índices |
|---|---|---|---|
| `users` | fullName, email, passwordHash (bcrypt), role, lastLoginAt | ambulatoryId → ambulatories | email único |
| `ambulatories` | code, name, type, municipality, parish, location (GeoJSON), services, openingHours, guards[guardState], lastReportedAt | updatedBy → users | `2dsphere`, parish+type |
| `supplies` | code, name, aliases, category, presentation, requiresPrescription | — | texto |
| `supplyStocks` | quantity, lowStockThreshold, stockState (calculado), expiresAt | ambulatoryId, supplyId | único (centro, insumo) |
| `protocolDocuments` | title, source, category, version, documentState, chunkCount | uploadedBy → users | status |
| `protocolChunks` | chunkIndex, text, embedding[512], category, containsRedFlags | documentId → protocolDocuments | documentId, category |
| `communityReports` | symptomCategory, concepts, embedding, location (~100 m), parish, ageRange, affectedCount | clusterId → epidemicAlerts | `2dsphere` |
| `epidemicAlerts` | centroid, radiusMeters, reportCount, avgSimilarity, topConcepts, severity, alertState, history[] | reportIds → communityReports | `2dsphere`, alertState |
| `campaigns` | type, title, place, parishes, startsAt, endsAt, campaignState, notifiedAt | ambulatoryId, relatedAlertId, createdBy | parishes+startsAt |
| `committees` | name, parishes, contacts[{channel, target, label}], subscriptions | — | parishes+status |
| `notifications` | kind, event, channel, title, message, notificationState, attempts, lastError | committeeId, refId | único (evento, contacto) |
| `deliveries` | code (12), quantity, deliveryState, voidReason, verifications | ambulatoryId, supplyId, deliveredBy | code único |
| `dispatchLogs` | intent, agents, redFlagIds, chunkIds, latencyMs, inputTokens, outputTokens, costUsd | — | status |

**Retención sin borrado físico** (`cronjobs/retention.cron.js`, diario): reportes a los 7 días → `status=false` sin vector ni conceptos; avisos a los 180 días y bitácora a los 90 → `status=false`.

## 5. API y tiempo real

45 endpoints REST bajo `/api`, con respuestas `{ ok: true, data }` y errores `{ ok: false, message, code, suggestion?, details? }`. Resumen por módulo:

| Módulo | Rutas | Acceso |
|---|---|---|
| health | `GET /api/health` | Público |
| auth / users / uploads | login, sesión, usuarios, imágenes | JWT (usuarios: admin) |
| ambulatories | centros, cercanos, detalle, insumos, disponibilidad, guardias, inventario | Público / coordinador / admin |
| ai | dispatch, safety, protocolos, búsqueda RAG | Público / epidemiología |
| epidemic-alerts | reportes, estadísticas, alertas, gestión | Público / epidemiología |
| campaigns / committees / notifications | jornadas, comités, avisos | Personal |
| deliveries | registrar, verificar, listar, anular | Público (verificar) / coordinador |

Eventos Socket.IO: `epidemic:alert`, `epidemic:alert:updated`, `supply:updated`, `ambulatory:updated`, `campaign:updated`, `notifications:dispatched`.

Contrato completo: `contratos-dominios/API-CONTRATOS.md`; colección Postman ejecutable: `contratos-dominios/postman/`.

## 6. Frontend y móvil

**Angular 22** (Standalone, Signals, sin zone.js): `core/` (servicio de API con URL desde `environment`, interceptor JWT, tiempo real, tema), `shared/` (mapa Leaflet, avisos) y `pages/` (orientador, mapa, insumos, radar, verificación, consola). Tema oscuro de alto contraste por defecto con tokens CSS para ambos modos.

**Android** (Kotlin, MVVM, Jetpack Compose, Retrofit + corrutinas): `data/` (modelos, API, repositorio, ubicación), `ui/screens` y `ui/viewmodels` con `StateFlow`. GPS con Fused Location y lector QR de Google Play services (sin permiso de cámara).

## 7. Seguridad

| Amenaza | Control |
|---|---|
| Acceso no autorizado | JWT con expiración, roles, coordinador limitado a su centro |
| Contraseñas | bcrypt; nunca se devuelven (`select: false`) |
| Abuso | Límite de peticiones general y por ruta (login, orientador, reportes, verificación) |
| Datos inválidos | Zod en entrada y salida; validación de Mongoose |
| Encabezados y origen | Helmet y CORS limitado a `CORS_ORIGIN` |
| Archivos | Solo JPG/PNG/WEBP de hasta 2 MB, nombre generado por el servidor |
| Secretos | `.env` fuera de Git; clave de IA solo en el backend; `ENV_FILE` para el servidor |
| Webhooks | Solo HTTPS en producción; firma HMAC-SHA256 de cada aviso si se configura `WEBHOOK_SECRET` |

## 8. Despliegue

```text
 Internet
    │ HTTPS (certificado SSL del servidor)
    ▼
 Nginx · coro-salud-ia.atd-latam.com · proxy y WebSocket
    │ http://127.0.0.1:18504
    ▼
 PM2 · app prj04-coro-salud-ia · node app.js (puerto 18504)
    │
    ▼
 MongoDB local · db_prj04_coro_salud
```

Configuración: `infra-docs/01-servidor/nginx-pm2/` (`nginx.conf` de la plantilla escucha en el puerto 80 y reenvía a 18504 con soporte de WebSocket; el certificado SSL lo gestiona el servidor; `ecosystem.config.cjs`, `deploy.sh`). Antes de actualizar se respaldan el código y la base (`mongodump`).

## 9. Decisiones principales

| Decisión | Motivo |
|---|---|
| Express 5 ESM + Zod en lugar de NestJS | Stack oficial de la cátedra; validación declarativa en una sola capa |
| Embeddings locales por *feature hashing* | Funciona sin internet ni costo; reproducible |
| Puntaje RAG híbrido con umbral 0,75 | Cumplir la política oficial sin bloquear respuestas pertinentes |
| Seguridad clínica determinista | No depender de que el LLM respete las reglas |
| Borrado lógico y archivo programado | Política de la cátedra y trazabilidad |
| Un solo puerto para API, portal y tiempo real | Despliegue simple detrás de Nginx |

Registro completo: `memory/architecture_decisions.md`.
