# MEMORY.md — prj06_salud_publica_ia

Memoria del proyecto Coro Salud Pública IA.

## Estado

- Backend NestJS sobre Express 5 operativo en `backend/api`.
- Frontend Angular Standalone en `frontend`, compila hacia `backend/public`.
- App móvil Android Kotlin MVVM en `movil` (scaffold completo, requiere Android Studio para compilar el APK).
- Base de datos MongoDB local/Atlas con índices `2dsphere`, únicos y TTL.

## Hitos

- 2026-12-09: Reorganización a la estructura oficial del proyecto y corrección de rutas. Stack validado (typecheck, 15 tests, build API y build Angular).
- 2026-12-12: Entrega obligatoria del backend inicial.
- 2027-01-24: Entrega final del proyecto (20 %).

## Referencias

- Contexto: `context/system_context.md`
- Decisiones: `memory/architecture_decisions.md`
- Errores resueltos: `memory/error_solutions.md`
