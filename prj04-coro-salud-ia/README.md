# Coro Salud IA

Proyecto 04 de 20 · `prj04-coro-salud-ia`
UNEFA Núcleo Falcón · Inteligencia Artificial (ESI-31153) · Grupo Coro Salud Pública IA

- **Dominio:** Red ambulatoria de Coro, insumos y radar epidemiológico
- **Puerto:** 18504
- **Base de datos:** db_prj04_coro_salud
- **Subdominio:** coro-salud-ia.atd-latam.com
- **Paquete Kotlin:** ve.edu.unefa.corosaludia

Sistema de orientación preventiva y vigilancia comunitaria para el **Municipio Miranda (Coro)** y el **eje Coro – La Vela**, estado Falcón, Venezuela.

> Orientación general de salud pública. **No** emite diagnósticos, **no** receta medicamentos ni dosis. Ante una emergencia: **911 / 171** y **Hospital Universitario Dr. Alfredo Van Grieken**.

## Arranque

```bash
cd backend
cp .env.example .env      # en Windows: copy .env.example .env
npm install
npm run dev               # requiere MongoDB en MONGO_URI
npm run dev:memory        # sin MongoDB: base en memoria con datos de demostración
```

Health: `http://localhost:18504/api/health` · Portal: `http://localhost:18504`.

Desarrollo del frontend con recarga en vivo (proxy hacia 18504):

```bash
cd frontend
npm install
npm start                 # http://localhost:4200
npm run build             # compila hacia backend/public
```

En Windows también: `infra-docs\02-deploy-local\start-stack.cmd` (un solo puerto) y `dev-stack.cmd` (API + Angular).

## Módulos

- `backend/` — Node 26 + Express 5 + Mongoose + Zod + Socket.IO. API modular en `api/` (`index.js` reúne health, auth, users, uploads, ambulatories, ai, epidemic-alerts, campaigns, committees, notifications, deliveries), configuración en `config/`, conexión en `databases/mongoDb/`, retención lógica en `cronjobs/`, carga inicial en `seed/`, conector MCP en `microservices/mcp-connector/`.
- `frontend/` — Angular 22 Standalone + Signals + Bootstrap 5.3 + Leaflet. Modo oscuro de alto contraste por defecto (modo claro opcional); URL de la API en `src/environments/`.
- `mobile/` — Kotlin MVVM + Jetpack Compose + Retrofit: centros cercanos por GPS, orientador, jornadas, reporte anónimo y lector QR de comprobantes.
- `infra-docs/` — `00-global` (arquitectura, reglas de negocio, contratos, modelo de datos), `01-servidor` (Nginx + PM2), `02-deploy-local`, `03-manuales-usuario`, `04-operacion`, `assets`, `_backups`, `_patches`, `otros`.
- `memory/` — bitácora por capa, decisiones de arquitectura y errores resueltos.

## Funcionalidades

- **Orientador multi-agente**: banderas rojas → enrutador → trabajador especializado → aduana ética Zod. RAG sobre protocolos aprobados con umbral 0,75 ("Sin datos verificados" por debajo). Claude opcional (`AI_PROVIDER=anthropic`) con timeout, máximo 2 reintentos y registro de costo.
- **Red ambulatoria y guardias** con mapa, filtros y centro abierto más cercano.
- **Insumos y vacunas** con existencias por centro en vivo y **comprobantes QR** verificables.
- **Radar epidemiológico** en vivo (Socket.IO): alerta con ≥ 5 reportes similares en 500 m y 24 h.
- **Jornadas y avisos** a comités de salud por Telegram, correo o webhook; **servidor MCP** `coro-salud` con 10 herramientas.
- **Consola de gestión** con JWT y roles (`coordinador_ambulatorio`, `epidemiologo`, `admin`).

## Calidad

```bash
npm --prefix backend test                              # 72 pruebas (MongoDB en memoria)
npm --prefix frontend test                             # 46 pruebas (Vitest: servicios, orientador, contraste AA)
npm --prefix frontend run build                        # escribe en backend/public
cd mobile && ./gradlew testDebugUnitTest assembleDebug # 8 pruebas + APK de depuración
node infra-docs/02-deploy-local/validar-prj04.mjs      # estructura y políticas oficiales
```

## Políticas aplicadas

- `status: Boolean` + `timestamps` en todos los modelos; borrado lógico (nunca físico).
- Validación Zod en todo `POST`/`PUT`/`PATCH`; errores `{ message, code }` con sugerencia legible.
- Campos en inglés camelCase y colecciones en plural.
- `.env` fuera de Git; solo `.env.example`.

Lee `AGENTS.md` antes de escribir código.
