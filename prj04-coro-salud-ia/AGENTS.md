# AGENTS.md · Coro Salud IA

Proyecto **04** de 20 · `prj04-coro-salud-ia`
UNEFA Núcleo Falcón · Sede Coro · Inteligencia Artificial (ESI-31153)
Docente director: Ing. Leonel Antonio Córdova
Grupo: Coro Salud Pública IA

## Identidad del proyecto

- **Dominio:** Red ambulatoria de Coro, insumos y radar epidemiológico
- **Puerto exclusivo:** `18504` (rango 18501–18520)
- **Base de datos:** `db_prj04_coro_salud`
- **Subdominio de testing:** `coro-salud-ia.atd-latam.com`
- **Paquete Kotlin:** `ve.edu.unefa.corosaludia`

## Reglas de aislamiento

1. Este proyecto es autocontenido: su propio Git, su propia base y su propio puerto.
2. Nunca importes código de otro `prjXX-*` ni compartas `node_modules`.
3. Nunca cambies el puerto, la base ni el subdominio sin autorización del docente.
4. El `.env` real no se versiona; solo se versiona `.env.example`.
5. El frontend compila hacia `backend/public/` para el despliegue estático.

## Reglas del dominio (seguridad clínica)

1. **Nunca diagnosticar, recetar ni dosificar.** Toda orientación lleva descargo ético y derivación a un centro. La aduana Zod de salida (`api/ai/ai.schema.js`) bloquea cualquier respuesta que lo incumpla.
2. **Banderas rojas primero.** `RedFlagAgent` se evalúa antes de cualquier modelo, RAG o escritura en base de datos.
3. **RAG con umbral 0,75.** Puntaje híbrido (cobertura + coseno); por debajo de `RAG_MIN_SCORE=0.75` la respuesta es "Sin datos verificados" y no se llama al LLM.
4. **Privacidad.** No se guarda el texto del ciudadano. Los reportes comunitarios se archivan a los 7 días (`status=false`, sin vector ni conceptos) por `cronjobs/retention.cron.js`.
5. **Radar.** Alerta solo con ≥ 5 reportes, similitud ≥ 0,82, radio ≤ 500 m y ventana ≤ 24 h.
6. **IA con límites.** Timeout `AI_TIMEOUT_MS`, máximo 2 reintentos (`AI_MAX_RETRIES`) y registro de cada llamada (lo enviado, tokens y costo) en consola y `dispatchLogs`. La clave vive solo en el backend.

## Stack obligatorio (sin excepciones)

| Capa | Tecnología | Regla dura |
|---|---|---|
| Backend | Node.js 26 ESM + Express 5 | `"type": "module"`; prohibido `require()`. |
| Validación | Zod | Todo `POST`/`PUT`/`PATCH` y toda salida de IA se valida con un schema Zod. |
| Base de datos | MongoDB + Mongoose | Solo `db_prj04_coro_salud`. `status: Boolean` + `timestamps` en todo schema; borrado lógico. Índices `2dsphere`. |
| Tiempo real | Socket.IO | Eventos con nombre en inglés (`epidemic:alert`, `supply:updated`, `campaign:updated`, …). |
| Frontend | Angular 22 Standalone + Signals + Bootstrap 5.3 | `signal()`, `computed()`, `effect()`; sin NgModules. Modo oscuro de alto contraste por defecto. URL base desde `environment`. |
| Móvil | Kotlin nativo + MVVM + Retrofit | App ciudadana sin sesión (no guarda tokens); GPS y lector QR. |
| IA | Router-Worker + MCP + guardrails | Clasificador, RAG documental, herramientas MCP y avisos a comités. |

Prohibido: Python para el backend, React, bases de datos compartidas, puertos fuera del rango 18501–18520 y borrado físico (`deleteOne`, `deleteMany`, `findByIdAndDelete`).

Formato de error de la API: `{ ok: false, message, code, suggestion?, details? }`.

## Protocolo de memoria (obligatorio)

Antes de tocar código, lee `AGENTS.md` y el archivo de la capa:

- `memory/backend.md` → modelos, rutas, Zod, RAG/MCP, Socket.IO.
- `memory/frontend.md` → componentes, Signals, estados, diseño.
- `memory/mobile.md` → pantallas Kotlin, Retrofit, permisos, APK.
- `memory/architecture_decisions.md` y `memory/error_solutions.md` → decisiones y errores resueltos.

Al terminar un cambio, agrega una viñeta con fecha:

```md
- 2027-01-13 · backend · Se agregó POST /api/orders con validación Zod y status booleano.
```

Sin entrada en `memory/`, la tarea no está terminada.

## Estructura

```text
prj04-coro-salud-ia/
├── AGENTS.md · MEMORY.md · README.md · opencode.json · .gitignore
├── memory/              backend.md · frontend.md · mobile.md · decisiones · errores
├── .opencode/           agents/ · commands/ · plugins/project-guard.ts · skills/
├── infra-docs/          00-global/ · 01-servidor/nginx-pm2/ · 02-deploy-local/ · 03-manuales-usuario/ · 04-operacion/ · assets/ · _backups/ · _patches/ · otros/
├── backend/
│   ├── app.js · bin/server.js · ecosystem.config.cjs · package.json · .env.example
│   ├── api/             index.js · health · auth · users · uploads · ambulatories · ai · epidemic-alerts · campaigns · committees · notifications · deliveries
│   ├── config/ · databases/mongoDb/ · helpers/ · middlewares/ (auth, error, rateLimits)
│   ├── microservices/   mcp-connector/ (servidor MCP) · notifications/ (Telegram, correo, webhook)
│   ├── cronjobs/        retention.cron.js (archivo lógico)
│   ├── seed/            cli.seeder.js · seed.js · data/
│   ├── tests/ · uploads/ · assets/ · backups/ · public/ (build de Angular)
├── frontend/            Angular 22 (src/app/core, shared, pages; src/environments)
└── mobile/              Kotlin MVVM (app/src/main/java/ve/edu/unefa/corosaludia)
```

## Comandos

```bash
cd backend
npm install
npm run dev          # node --watch app.js (MongoDB según MONGO_URI)
npm run dev:memory   # MongoDB en memoria + datos de demostración
npm run seed         # carga inicial idempotente
npm test             # 72 pruebas (MongoDB en memoria)
npm run mcp          # servidor MCP coro-salud por stdio

cd ../frontend && npm test         # 46 pruebas (Vitest + jsdom)
npm run build                      # compila hacia backend/public
node ../infra-docs/02-deploy-local/validar-prj04.mjs   # estructura y políticas oficiales
```

## Definición de terminado

- Arranca en el puerto `18504` y conecta a `db_prj04_coro_salud`.
- Cada endpoint `POST`/`PUT`/`PATCH` valida con Zod y responde errores `{ message, code }`.
- Cada schema tiene `status: Boolean`, `timestamps: true` e índices; sin borrado físico.
- `npm test`, `npm run build` (frontend) y `gradlew testDebugUnitTest assembleDebug` (móvil) en verde.
- `memory/<capa>.md` tiene la entrada del cambio.
- README y `.env.example` actualizados.
- Sin `.env`, `node_modules`, `dist`, APK ni `.jks` en Git.
