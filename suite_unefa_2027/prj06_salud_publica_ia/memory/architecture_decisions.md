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

## Pendientes

- Autenticación JWT + RBAC.
- Actualización de Angular 20 → 22.
- Migración de validación a Zod si se exige explícitamente.
