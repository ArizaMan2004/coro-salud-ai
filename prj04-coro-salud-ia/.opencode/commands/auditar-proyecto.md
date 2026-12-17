---
description: Auditar la estructura y los schemas del proyecto
agent: auditor-proyecto
---

Audita `prj04-coro-salud-ia`:

1. Verifica puerto 18504 y base db_prj04_coro_salud.
2. Revisa `backend/api/users/user.model.js` y `backend/api/projects/project.model.js`.
3. Comprueba `status`, `createdAt`, `updatedAt` e índices.
4. Revisa Zod en `POST`/`PUT`.
5. Reporta hallazgos por severidad y un veredicto.
