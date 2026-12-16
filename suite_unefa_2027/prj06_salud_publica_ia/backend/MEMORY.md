# MEMORY.md — Backend

## Estado (2026-12-16)

- Express 5 ESM + Zod + Mongoose 9 + Socket.IO (reemplaza la API NestJS anterior; ver `../memory/architecture_decisions.md`).
- Módulos: `auth`, `users`, `ambulatories`, `ai` (dispatch multi-agente + RAG), `epidemic-alerts` (radar).
- JWT + roles (`coordinador_ambulatorio`, `epidemiologo`, `admin`) y rate limiting por ruta.
- Embeddings locales deterministas (`api/ai/rag/embedder.js`); Claude opcional con `LLM_PROVIDER=anthropic`.

## Comandos verificados

- `npm test` ✅ 57 pruebas (MongoDB en memoria; incluye avisos con webhook real local, cliente MCP en memoria y comprobantes QR)
- `npm run mcp` ✅ verificado con un cliente MCP por stdio
- `npm run dev:memory` ✅ arranca, siembra 8 centros, 8 insumos, 12 protocolos

## Conector MCP (2026-12-16)

- Avisos automáticos a comités por parroquia (alertas y jornadas), canales Telegram / correo / webhook, modo simulado por defecto.
- Servidor MCP `coro-salud` con 10 herramientas en `microservices/mcp-connector`.

## Comprobantes QR (2026-12-16)

- `/api/deliveries`: registrar entrega (descuenta inventario), verificar (público), anular, listar.

## Pendientes

- Lectura de protocolos en PDF (hoy solo .txt/.md o JSON).
- Refresh tokens y auditoría de acciones administrativas.
- Endpoint de manifiesto de versión APK.
- Reemplazar datos de demostración por el directorio y protocolos oficiales (MPPS).

- Recordatorio automático el día antes de cada jornada (requiere un planificador).
- Canal WhatsApp (requiere cuenta empresarial).
