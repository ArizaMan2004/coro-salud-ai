# MEMORY.md — Backend

## Estado (2026-12-16)

- Express 5 ESM + Zod + Mongoose 9 + Socket.IO (reemplaza la API NestJS anterior; ver `../memory/architecture_decisions.md`).
- Módulos: `auth`, `users`, `ambulatories`, `ai` (dispatch multi-agente + RAG), `epidemic-alerts` (radar).
- JWT + roles (`coordinador_ambulatorio`, `epidemiologo`, `admin`) y rate limiting por ruta.
- Embeddings locales deterministas (`api/ai/rag/embedder.js`); Claude opcional con `LLM_PROVIDER=anthropic`.

## Comandos verificados

- `npm test` ✅ 50 pruebas (MongoDB en memoria; incluye avisos con webhook real local y cliente MCP en memoria)
- `npm run mcp` ✅ verificado con un cliente MCP por stdio
- `npm run dev:memory` ✅ arranca, siembra 8 centros, 8 insumos, 12 protocolos

## Conector MCP (2026-12-16)

- Avisos automáticos a comités por parroquia (alertas y jornadas), canales Telegram / correo / webhook, modo simulado por defecto.
- Servidor MCP `coro-salud` con 10 herramientas en `microservices/mcp-connector`.

## Pendientes

- Adaptar la app Kotlin a las rutas nuevas (`/api/ambulatories`, `/api/ai/dispatch`, `/api/epidemic-alerts`). El frontend Angular ya está adaptado.
- Trazabilidad QR de entregas (`/supplies/verify`, `/supplies/qr` del backend anterior).
- Lectura de protocolos en PDF (hoy solo .txt/.md o JSON).
- Refresh tokens y auditoría de acciones administrativas.
- Endpoint de manifiesto de versión APK.
- Reemplazar datos de demostración por el directorio y protocolos oficiales (MPPS).

- Recordatorio automático el día antes de cada jornada (requiere un planificador).
- Canal WhatsApp (requiere cuenta empresarial).
