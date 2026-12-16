# Backend — Coro Salud Pública IA

API REST + Motor Multi-Agente RAG + Radar epidemiológico en **Node.js 26 ESM + Express 5 + Zod + Mongoose + Socket.IO**
(Prompt 1.1 del Manual Maestro). Estructura según la guía del kit (`AGENTS.md` §3).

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
├── bin/server.js          # clase WebServer (plantilla del kit)
├── config/env.js          # variables de entorno validadas con Zod
├── databases/             # conexión MongoDB (o MongoDB en memoria)
├── helpers/ middlewares/  # errores legibles, validación, geo, auth, rate limit
├── microservices/         # notifications/ (Telegram, correo, webhook) y mcp-connector/ (servidor MCP)
├── seeders/               # datos de demostración (centros, insumos, protocolos)
├── tests/                 # node:test + supertest sobre MongoDB en memoria
├── server/scripts/        # dev-stack.cmd / start-stack.cmd
├── public/                # build de Angular (lo genera el frontend)
├── uploads/               # images/, documents/ (protocolos), apks/
├── ecosystem.config.cjs   # PM2
└── index.js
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

- Salud: `GET http://localhost:18519/api/health`
- `npm run seed` imprime una contraseña temporal para `admin@coro-salud.local` si no defines `SEED_ADMIN_PASSWORD`.

## Pruebas

```powershell
npm test   # 57 pruebas: ética, banderas rojas, geobúsqueda, RAG, radar, permisos, avisos, servidor MCP y comprobantes QR
```

## IA

- `LLM_PROVIDER=local` (por defecto): todo funciona sin internet ni claves. El orientador responde con
  fragmentos de los protocolos (no inventa texto).
- `LLM_PROVIDER=anthropic`: Claude clasifica la intención y redacta la orientación. Las banderas rojas y la
  aduana ética siguen siendo deterministas; si la respuesta del modelo incumple una regla, se usa la versión local.
  Credenciales: `ant auth login` o `ANTHROPIC_API_KEY`.

Contratos completos en `../context/api_contracts.md`.

## Conector MCP y avisos a comités

`npm run mcp` arranca el servidor MCP `coro-salud` (stdio). Configuración, herramientas y canales en
[`microservices/mcp-connector/README.md`](microservices/mcp-connector/README.md).
