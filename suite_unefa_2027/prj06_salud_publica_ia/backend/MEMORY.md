# MEMORY.md — Backend

## Estado

- NestJS 11 sobre Express 5, TypeScript estricto, MongoDB/Mongoose.
- Módulos: `catalog`, `orientation`, `epidemiology` (+ gateway Socket.IO).
- Seguridad clínica en `src/health.ts` (banderas rojas, disclaimer, similitud).
- IA: `src/connectors/ai/ai-gateway.connector.ts` (remoto con fallback local determinista).

## Comandos verificados

- `npm run typecheck` ✅
- `npm test` ✅ 15 pruebas / 2 suites
- `npm run build` ✅

## Pendientes

- Autenticación JWT + RBAC.
- Rate limiting.
- Migrar validación a Zod si el docente lo exige.
- Endpoint de manifiesto de versión APK.
