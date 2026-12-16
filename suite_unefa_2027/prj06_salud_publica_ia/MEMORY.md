# MEMORY.md — prj06_salud_publica_ia

Memoria del proyecto Coro Salud Pública IA.

## Estado

- Backend Express 5 ESM + Zod + Mongoose en `backend/` (2026-12-16, reemplaza la API NestJS). JWT + roles, rate limit, motor multi-agente RAG y radar.
- Frontend Angular 22 Standalone + Signals en `frontend` (2026-12-16, 5 vistas + consola con login), compila hacia `backend/public`.
- Conector MCP `coro-salud` y avisos automáticos a comités de salud (2026-12-16, Prompt 3.1).
- App móvil Kotlin reescrita y compilada (2026-12-16, Prompt 4.1): GPS, orientador, jornadas, reporte anónimo y lector QR de comprobantes.
- Base de datos MongoDB local/Atlas con índices `2dsphere`, únicos y TTL.

## Hitos

- 2026-12-09: Reorganización a la estructura oficial del proyecto y corrección de rutas. Stack validado (typecheck, 15 tests, build API y build Angular).
- 2026-12-12: Entrega obligatoria del backend inicial.
- 2027-01-24: Entrega final del proyecto (20 %).

## Referencias

- Contexto: `context/system_context.md`
- Decisiones: `memory/architecture_decisions.md`
- Errores resueltos: `memory/error_solutions.md`
