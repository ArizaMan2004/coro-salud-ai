# Decisiones de arquitectura

## 2026-12-09 — Reorganización a la estructura oficial UNEFA

- **Contexto:** el proyecto estaba en `apps/api` + `apps/web` dentro de un repo con una app Next.js heredada.
- **Decisión:** reorganizar en sitio a `suite_unefa_2027/prj06_salud_publica_ia/` con capas `backend/`, `frontend/`, `movil/` e `infra-docs/`, y documentos de gobernanza (`AGENTS.md`, `context/`, `skills/`, `memory/`).
- **Consecuencia:** se actualizaron rutas de build (`angular.json` → `../backend/public`), servido de estáticos (`main.ts` → `../../public`), scripts de arranque, PM2 y `.gitignore`. La app Next.js de la raíz se conserva como legado, fuera del stack.

## 2026-12-09 — Se mantiene NestJS sobre Express 5

- **Contexto:** el kit sugiere Express 5 ESM puro; la API existente usa NestJS 11.
- **Decisión:** conservar NestJS (que corre sobre Express 5) en `backend/api` para no reescribir una API ya probada, y documentar la equivalencia con el stack oficial.
- **Pendiente:** evaluar una capa `bin/server.js` compatible con el kit si el docente la exige.

## 2026-12-09 — Móvil Kotlin MVVM

- **Decisión:** app Android nativa en Kotlin con MVVM, Jetpack Compose, Retrofit y Corrutinas, alineada al stack del proyecto (`Kotlin MVVM`).
- **Consecuencia:** estructura en `movil/app/src/main/java/.../{models,services,screens,components,viewmodels,ui/theme}`.

## 2026-12-16 — Backend reescrito en Express 5 ESM + Zod (reemplaza NestJS)

- **Contexto:** el Documento Maestro y el Prompt 1.1 piden Node.js 26 ESM + Express 5 + Zod; la API NestJS usaba TypeScript + class-validator y no tenía autenticación ni rate limiting.
- **Decisión:** nueva API en `backend/` con la estructura del kit (`api/<modulo>`, `bin/server.js` con la clase WebServer, `helpers`, `middlewares`, `seeders`). Módulos: `auth`, `users`, `ambulatories`, `ai`, `epidemic-alerts`. Se reutilizan del backend anterior: centros y protocolos del seed, reglas de privacidad (sin texto, TTL 7 días), contactos 911/171 y varias banderas rojas.
- **Consecuencia:** las rutas cambian (`/api/v1/*` → `/api/ambulatories`, `/api/ai/dispatch`, `/api/epidemic-alerts`); el frontend Angular y la app Kotlin deben adaptarse. Se mantiene el namespace Socket.IO `/radar` por compatibilidad.

## 2026-12-16 — Reglas éticas en código, no solo en el prompt

- **Decisión:** `RedFlagAgent` determinista se ejecuta antes que todo; una aduana Zod de salida rechaza dosis, frecuencias, indicaciones de fármacos, suspensión de tratamientos y diagnósticos, y exige el descargo literal. Si bloquea texto del LLM se usa la versión local extractiva; si no, una respuesta segura.
- **Motivo:** un LLM puede ignorar el system prompt; la métrica exige 0 % de prescripciones y 100 % de descargos.

## 2026-12-16 — Embeddings locales deterministas y LLM opcional

- **Decisión:** embeddings por *feature hashing* (conceptos clínicos en español con peso 5, palabras 1, trigramas 0,15; dimensión 512). Funciona sin internet ni claves. Claude es opcional (`LLM_PROVIDER=anthropic`, modelo `claude-opus-5-5`, esfuerzo bajo, *fallback* del servidor activado) solo para clasificar intención y redactar.
- **Calibración:** reportes del mismo cuadro → similitud 0,83–0,98; categorías distintas → ≈0. Se mantiene el umbral del radar 0,82. Para el RAG se usa `RAG_MIN_SIMILARITY=0.35` (consulta corta vs. fragmento largo).
- **Pendiente:** evaluar un modelo de embeddings semánticos; cambiarlo obliga a re-indexar y recalibrar.

## 2026-12-16 — Modelo de datos

- Colecciones: `ambulatories` (guardias como subdocumentos con fechas), `supplies` (catálogo) + `supplystocks` (inventario por centro, estado calculado por el servidor), `protocoldocuments` + `protocolchunks` (RAG), `communityreports` (TTL 7 días, sin texto), `epidemicalerts` (con historial), `users`, `dispatchlogs` (solo metadatos, TTL 90 días).
- Coordenadas GeoJSON `[lng, lat]` con índices `2dsphere`; Zod rechaza ubicaciones fuera de Coro–La Vela.

## 2026-12-16 — bcryptjs en lugar de bcrypt nativo

- **Motivo:** `bcrypt` requiere compilar un módulo nativo (problemático en Windows / Node 26); `bcryptjs` es compatible y no necesita compilación.

## 2026-12-16 — Frontend Angular 22 (Prompt 2.1)

- **Decisión:** se reescribe el frontend sobre la base visual anterior (paleta y estilos) en Angular 22.3, sin zone.js, con Router y las 5 vistas del Documento Maestro como rutas lazy (`/orientador`, `/mapa`, `/insumos`, `/radar`, `/gestion`).
- **Mapa:** Leaflet + teselas de OpenStreetMap, marcadores circulares (sin imágenes) y círculos de alerta.
- **Tiempo real:** un único `RealtimeService` (Socket.IO, namespace raíz) que expone signals y Subjects; aviso global al crearse una alerta.
- **Sesión:** JWT en `sessionStorage`, interceptor que añade el token y guard para `/gestion`.
- **Backend:** `GET /api/ambulatories/:id` ahora incluye `guards` vigentes y futuras, porque la consola reemplaza la lista completa y sin ellas se perderían las guardias programadas.

## 2026-12-16 — Conector MCP y avisos a comités (Prompt 3.1)

- **Decisión:** dos piezas. (1) El backend emite avisos automáticos a los comités de salud por parroquia (alerta nueva o escalada, jornada programada o suspendida) mediante una bandeja de salida idempotente (`notifications`) y adaptadores de canal (Telegram, correo con nodemailer, webhook con firma HMAC). (2) Un servidor MCP `coro-salud` (`@modelcontextprotocol/sdk`, stdio) con 10 herramientas que operan la API con una cuenta de servicio.
- **Por qué por la API y no directo a MongoDB:** así el asistente queda sujeto a Zod, roles y la aduana ética.
- **Modo simulado por defecto:** el sistema funciona sin credenciales externas (regla 5 de MCP_External_Connectors); los avisos quedan registrados como `SIMULADO`.
- **Nuevas colecciones:** `committees`, `campaigns`, `notifications` (TTL 180 días).
- **Configuración:** OpenCode en `.opencode/opencode.json` con credenciales por `{env:...}`; nunca en el repositorio.

## 2026-12-16 — App móvil Kotlin y comprobantes QR (Prompt 4.1)

- **App:** reescrita sobre el backend Express con 5 pestañas (Cerca por GPS, Orientar, Jornadas, Radar con reporte anónimo, Verificar QR). MVVM con `StateFlow`, `AppContainer` manual, Fused Location y lector QR de Google Play services (sin permiso de cámara). Radar por consulta cada 30 s.
- **Compilación verificada:** JDK 17 + Android SDK 35 + Gradle 8.11.1 (wrapper incluido en el repo). Pruebas JVM con MockWebServer y prueba de contrato contra la API real.
- **Comprobantes QR:** nueva colección `deliveries`; el QR codifica una URL pública de verificación para que funcione con la app y con cualquier cámara. Código aleatorio de 12 caracteres (~59 bits) en lugar de firmar el QR: la verificación siempre consulta al servidor y permite anular.
- **Web:** registro de entregas con QR imprimible en la consola y página pública `/verificar/:code`.

## 2026-12-16 — Alineación con la estructura y las políticas oficiales (suite-unefa-2027)

- **Identidad:** la fuente definitiva es `suite-unefa-2027/MEMORY.md` + `projects.json`: carpeta `prj04-coro-salud-ia`, puerto **18504**, base **db_prj04_coro_salud**, paquete `ve.edu.unefa.corosaludia`. Se descartan los datos anteriores (prj06/prj19, puerto 18519, `db_coro_salud_ia`). El validador oficial `validar-puertos.mjs` pasa con este proyecto.
- **Estructura:** `app.js` como entrada, `api/index.js` reúne todos los enrutadores, `databases/mongoDb/connection.js`, `middlewares/error.js`, `seed/`, `cronjobs/`, `memory/<capa>.md`, `.opencode/` e `infra-docs/` de la plantilla. Los antiguos `context/` y `skills/` se movieron a `infra-docs/00-global` y `.opencode/skills`.
- **Borrado lógico:** `status: Boolean` es el interruptor de existencia en los 12 modelos; los estados de negocio usan nombres propios (`alertState`, `stockState`, …) para no chocar con él. Se cambió también la API, el frontend, la app y el MCP para que todo use los mismos nombres. Los valores de los enumerados (`ACTIVA`, `DISPONIBLE`…) siguen en español porque son datos del dominio que ve la población.
- **Retención sin TTL:** los índices TTL borraban físicamente. Se reemplazaron por `cronjobs/retention.cron.js` (diario): reportes a 7 días → `status=false` y sin vector ni conceptos (minimización de datos); avisos a 180 días y bitácora del orientador a 90 → `status=false`.
- **Puntaje RAG 0,75:** con los embeddings locales el coseno de una coincidencia fuerte ronda 0,41–0,47 (consultas ajenas < 0,08), así que 0,75 sobre el coseno puro bloquearía todo. Se define `score = 0,6·cobertura + 0,4·min(1, coseno/0,4)`, donde *cobertura* es la fracción del peso de la consulta (conceptos, palabras, trigramas) presente en el fragmento. Medido: consultas respaldadas 0,75–0,96; sin protocolo 0,36–0,71; ajenas ≤ 0,22. Por debajo de 0,75 la respuesta es "Sin datos verificados" y no se llama al LLM.
- **Costo de IA:** cada llamada registra modelo, lo enviado (tamaños e ids de fragmentos; nunca el texto del ciudadano, por privacidad), tokens y costo (precios por millón de tokens en `api/ai/llm/anthropic.js`). Reintentos limitados a `AI_MAX_RETRIES` ≤ 2.
- **Errores:** formato oficial plano `{ ok:false, message, code }` + `suggestion` y `details` para la UX (antes anidado en `error`).
- **Tema:** modo oscuro de alto contraste por defecto con la paleta oficial; texto #0b0f14 sobre primario, acento y peligro para cumplir AA (el blanco sobre #2f81f7 da 3,9:1). Modo claro opcional.
- **Móvil sin sesión:** la app es ciudadana y no maneja JWT; la regla de `EncryptedSharedPreferences` aplicará cuando exista inicio de sesión.

## 2026-12-16 — Vacunación y control prenatal en el orientador

- **Contenido:** 5 protocolos de orientación general (OPS/OMS: inicio del control prenatal antes de las 12 semanas, al menos 8 controles, esquema que empieza al nacer, no reiniciar vacunas atrasadas, resfriado leve no impide vacunar). Sin fármacos ni dosis; se mantienen como demo hasta validarlos con el MPPS. Las edades exactas de cada vacuna las indica el vacunatorio (no se inventan).
- **Enrutamiento:** antes, "¿cuándo vacuno a mi bebé?" iba al buscador de insumos y "¿cada cuánto voy a control?" al localizador; ahora las preguntas informativas sobre esos temas van al RAG y las de "dónde/hay" siguen igual.
- **Cobertura sin relleno:** "debo", "voy", "estoy"… no aparecen en ningún protocolo y bajaban el puntaje de consultas pertinentes; se excluyen solo del cálculo de cobertura (los vectores guardados no cambian y el radar no se afecta). Consultas ajenas siguen en 0,04–0,22.
- **Seguridad:** la advertencia de hinchazón repentina va en la misma oración que la de pies hinchados, para que el extractor nunca muestre una sin la otra; y los signos de preeclampsia son bandera roja (emergencia antes del RAG).

## 2026-12-17 — Evidencias de entrega

- **Pruebas del frontend:** constructor oficial `@angular/build:unit-test` con Vitest y jsdom (sin navegador), en lugar de Karma. La prueba de contraste lee `src/styles.css` y mide WCAG sobre los tokens reales de ambos temas.
- **Postman:** la colección se genera desde un script versionado (`build-collection.mjs`) para regenerarla cuando cambie la API; se ejecuta en orden con Newman y no guarda credenciales (entorno con `adminPassword` vacío).
- **Documentos del P1:** fuentes Markdown en `infra-docs/00-global/entregables/` (documento principal, estudio, requerimientos y casos de uso, arquitectura y modelo de datos, planificación y riesgos); los PDF se generan aparte y no se versionan.

## Pendientes

- Lectura de protocolos PDF; protocolos y directorio oficiales del MPPS.
- Refresh tokens y auditoría de acciones administrativas.
