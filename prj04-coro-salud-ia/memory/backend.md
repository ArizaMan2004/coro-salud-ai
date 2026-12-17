# memory/backend.md · Coro Salud IA

## Backend · Node 26 ESM + Express 5 + Mongoose + Zod

Bitácora técnica de la capa. Cada cambio termina con una viñeta fechada.

## Bitácora

- 2026-12-08 · backend · Se creó el esqueleto del proyecto 04 (suite-unefa-2027).
- 2026-12-16 · backend · API Express 5 ESM + Zod + Mongoose 9 + Socket.IO (reemplaza la API NestJS): auth JWT con roles, users, ambulatories, ai (orientador multi-agente + RAG), epidemic-alerts (radar).
- 2026-12-16 · backend · Conector MCP `coro-salud` (10 herramientas) y avisos automáticos a comités por Telegram, correo y webhook (modo simulado por defecto).
- 2026-12-16 · backend · Comprobantes QR de entrega en `/api/deliveries` (registrar, verificar público, anular, listar).
- 2026-12-16 · backend · Estructura oficial: `app.js`, `api/index.js`, `api/health`, `api/uploads`, `databases/mongoDb/connection.js`, `middlewares/error.js`, `seed/cli.seeder.js`, archivos `*.router.js`.
- 2026-12-16 · backend · Puerto 18504 y base `db_prj04_coro_salud`; variables `CORS_ORIGIN`, `AI_PROVIDER`, `AI_MODEL`, `AI_API_KEY`, `AI_TIMEOUT_MS`, `AI_MAX_RETRIES` (≤ 2), `RAG_MIN_SCORE`.
- 2026-12-16 · backend · `status: Boolean` (default true, indexado) + `timestamps` + colección en plural en los 13 modelos; estados de negocio renombrados (`guardState`, `stockState`, `campaignState`, `deliveryState`, `alertState`, `documentState`, `notificationState`).
- 2026-12-16 · backend · Sin borrado físico: `DELETE /api/committees/:id` es baja lógica; los TTL se reemplazan por `cronjobs/retention.cron.js` (archiva reportes a 7 días quitando vector y conceptos, avisos a 180 y bitácora a 90).
- 2026-12-16 · backend · Errores `{ ok:false, message, code, suggestion?, details? }` en `middlewares/error.js`.
- 2026-12-16 · backend · Puntaje RAG híbrido `0,6·cobertura + 0,4·min(1, coseno/0,4)` con umbral 0,75; respuesta "Sin datos verificados" por debajo.
- 2026-12-16 · backend · Cada llamada a Claude registra lo enviado (tamaños e ids de fragmentos, nunca el texto del ciudadano), tokens y costo en US$; totales por consulta en `dispatchLogs`.
- 2026-12-16 · backend · `tests/policies.test.js`: identidad oficial, esquemas, ausencia de borrado físico, retención, umbral RAG y costo. `npm test` → 64/64.

- 2026-12-16 · backend · Protocolos de vacunación (esquema, vacunas atrasadas/tarjeta perdida/cuándo posponer, reacciones) y prenatales (control prenatal y señales de alarma, alimentación y cuidados); 15 protocolos en total. El seed versiona cada protocolo y retira lógicamente la versión anterior.
- 2026-12-16 · backend · RouterAgent: preguntas informativas sobre vacunación o embarazo van al RAG; con "dónde/hay/ambulatorio" siguen a centro o insumo. Concepto `hinchazon`.
- 2026-12-16 · backend · Cobertura RAG sin palabras de relleno de la pregunta (`QUERY_FILLERS`; el embedding no cambia). El extractor de oraciones pondera menos los conceptos de contexto y descarta oraciones < 60 % de la mejor.
- 2026-12-16 · backend · Bandera roja `SIGNOS_PREECLAMPSIA` (embarazo + hinchazón de cara/manos, visión borrosa o dolor de cabeza fuerte). `npm test` → 69/69.
- 2026-12-16 · backend · Prueba mínima de la guía: el arranque falla (exit 1) sin `JWT_SECRET` en producción o con un puerto fuera de 18501–18520. `ENV_FILE` permite elegir el archivo de variables (p. ej. `.env.prod`). `.gitattributes` fija LF para `gradlew` y `.sh`. `npm test` → 70/70.
- 2026-12-16 · entrega · ZIP P2 (`prj04-coro-salud-ia.zip`, 231 archivos) verificado desde cero: `npm ci` + 70 pruebas, build Angular, arranque en 18504, APK + 8 pruebas y `validar-puertos.mjs` en verde.
- 2026-12-17 · backend · Fix del radar: con textos idénticos el coseno daba 1.0000000000000002 y la alerta fallaba (`avgSimilarity` > 1); `cosineSimilarity` se acota a [-1, 1]. Prueba `tests/radar-regression.test.js`. `npm test` → 72/72, cobertura de líneas 92,7 %.
- 2026-12-17 · backend · Colección Postman generada por `infra-docs/00-global/contratos-dominios/postman/build-collection.mjs` (9 carpetas, 54 peticiones, 110 aserciones sin fallas con Newman). Credenciales solo por entorno.
- 2026-12-17 · backend · Textos de privacidad corregidos: los reportes "se archivan sin los detalles" a los 7 días (ya no "se borran").


## Modelos Mongoose

Todos con `status: Boolean` (borrado lógico) y `timestamps`. Detalle en `infra-docs/00-global/MODELO-DATOS.md`.

- `users` — fullName, email, passwordHash (bcrypt), role, ambulatoryId, lastLoginAt.
- `ambulatories` — code, name, type, municipality, parish, location (2dsphere), services, openingHours, guards[guardState], lastReportedAt.
- `supplies` / `supplyStocks` — catálogo de insumos; existencias por centro con `stockState` calculado por el servidor.
- `protocolDocuments` / `protocolChunks` — protocolos RAG (`documentState`) y fragmentos con embedding.
- `communityReports` / `epidemicAlerts` — reportes anónimos (2dsphere) y alertas del radar (`alertState`, history).
- `campaigns` (`campaignState`), `committees`, `notifications` (`notificationState`), `deliveries` (`deliveryState`), `dispatchLogs` (auditoría del orientador con tokens y costo).

## Rutas Express 5

- `GET /api/health`
- `/api/auth` (login, me) · `/api/users` (admin) · `/api/uploads` (imágenes JPG/PNG/WEBP ≤ 2 MB)
- `/api/ambulatories` (listar, cercanos, detalle, guardias, inventario, disponibilidad de insumos)
- `/api/ai` (`POST /dispatch`, reglas de seguridad, protocolos, búsqueda RAG)
- `/api/epidemic-alerts` (reportes, alertas, estadísticas, gestión de `alertState`)
- `/api/campaigns`, `/api/committees`, `/api/notifications`, `/api/deliveries`

## Validación Zod

- Entrada: `helpers/validate.js` valida body, query y params de cada ruta; `config/env.js` valida el entorno al arrancar.
- Salida de IA: `api/ai/ai.schema.js` (`DispatchOutputSchema`) con reglas éticas (sin diagnóstico, fármacos ni dosis).

## IA / RAG / MCP

- Router-Worker: RedFlagAgent → RouterAgent → Triage / Locator / Supply / Report → aduana Zod.
- Embeddings locales deterministas (feature hashing: conceptos 5, palabras 1, trigramas 0,15; 512 dimensiones).
- Claude opcional (`AI_PROVIDER=anthropic`, `claude-opus-5-5`, esfuerzo bajo, respaldo del servidor ante rechazos).
- MCP: `microservices/mcp-connector/server.js` (stdio), declarado en `opencode.json`.

## Pendientes

- Lectura de protocolos en PDF (hoy .txt/.md o JSON).
- Refresh tokens y auditoría de acciones administrativas.
- Manifiesto `uploads/apks/version.json` para la app.
- Recordatorio automático el día antes de cada jornada.
