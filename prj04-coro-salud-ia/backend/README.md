# Backend — Coro Salud IA (prj04 · puerto 18504 · db_prj04_coro_salud)

API REST + Motor Multi-Agente RAG + Radar epidemiológico en **Node.js 26 ESM + Express 5 + Zod + Mongoose + Socket.IO**
(Prompt 1.1 del Manual Maestro). Estructura oficial de `suite-unefa-2027` (ver `../AGENTS.md`).

```text
backend/
├── api/
│   ├── auth/              # login JWT (personal autorizado)
│   ├── users/             # usuarios y roles (admin)
│   ├── ambulatories/      # centros GeoJSON, guardias, catálogo e inventario de insumos
│   ├── ai/                # /api/ai/dispatch: RedFlag → Router → Workers → aduana Zod; RAG de protocolos
│   ├── epidemic-alerts/   # reportes anónimos, radar (≥5, ≥0.82, 500 m, 24 h) y alertas Socket.IO
│   ├── campaigns/         # jornadas preventivas (vacunación, prenatal, fumigación…)
│   ├── committees/        # comités de salud por parroquia y sus canales
│   ├── notifications/     # bandeja de avisos y reparto automático (conector)
│   └── deliveries/        # comprobantes QR de entrega de insumos
├── api/index.js           # enrutador central (+ health/ y uploads/)
├── app.js                 # punto de entrada
├── bin/server.js          # clase WebServer
├── config/env.js          # variables de entorno validadas con Zod
├── databases/mongoDb/     # connection.js (MongoDB o MongoDB en memoria)
├── helpers/ middlewares/  # errores legibles (error.js), validación, geo, auth, rate limit
├── cronjobs/              # retention.cron.js: archivo lógico diario (sin borrado físico)
├── microservices/         # notifications/ (Telegram, correo, webhook) y mcp-connector/ (servidor MCP)
├── seed/                  # cli.seeder.js + seed.js + data/ (centros, insumos, protocolos)
├── tests/                 # node:test + supertest sobre MongoDB en memoria
├── public/                # build de Angular (lo genera el frontend)
├── uploads/               # images/, documents/ (protocolos), apks/
└── ecosystem.config.cjs   # PM2 (app prj04-coro-salud-ia, script app.js)
```

## Arranque rápido

```powershell
cd backend
npm install
npm run dev:memory     # sin instalar MongoDB: base en memoria + datos demo (se pierden al apagar)
# o, con MongoDB local/Atlas:
copy .env.example .env  # y ajusta MONGO_URI, JWT_SECRET...
npm run seed
npm run dev
```

- Salud: `GET http://localhost:18504/api/health`
- `npm run seed` imprime una contraseña temporal para `admin@coro-salud.local` si no defines `SEED_ADMIN_PASSWORD`.

## Pruebas

```powershell
npm test   # 69 pruebas: ética, banderas rojas, geobúsqueda, RAG, radar, permisos, avisos, MCP, comprobantes QR y políticas oficiales
```

## IA

- `AI_PROVIDER=local` (por defecto): todo funciona sin internet ni claves. El orientador responde con
  fragmentos de los protocolos (no inventa texto).
- `AI_PROVIDER=anthropic`: Claude clasifica la intención y redacta la orientación. Las banderas rojas y la
  aduana ética siguen siendo deterministas; si la respuesta del modelo incumple una regla, se usa la versión local.
  Credenciales: `AI_API_KEY` (o `ant auth login` / `ANTHROPIC_API_KEY`), solo en el backend. Timeout `AI_TIMEOUT_MS`,
  máximo 2 reintentos (`AI_MAX_RETRIES`) y registro en consola de cada llamada (lo enviado, tokens y costo).
- RAG: puntaje híbrido con umbral oficial `RAG_MIN_SCORE=0.75`; por debajo, "Sin datos verificados".

## Políticas

- `status: Boolean` + `timestamps` en todos los modelos; borrado lógico (`tests/policies.test.js` lo verifica).
- Errores `{ ok:false, message, code, suggestion?, details? }`.

Contratos completos en `../infra-docs/00-global/contratos-dominios/API-CONTRATOS.md`; modelo de datos en `../infra-docs/00-global/MODELO-DATOS.md`.

## Conector MCP y avisos a comités

`npm run mcp` arranca el servidor MCP `coro-salud` (stdio). Configuración, herramientas y canales en
[`microservices/mcp-connector/README.md`](microservices/mcp-connector/README.md).
