---
description: Checklist previo al despliegue del proyecto
---

Revisa antes de publicar:

- [ ] `PORT=18504` y `MONGO_URI` con `db_prj04_coro_salud`.
- [ ] `backend/.env` existe solo en el servidor.
- [ ] `memory/backend.md` actualizado.
- [ ] `infra-docs/01-servidor/nginx-pm2/nginx.conf` apunta a 18504.
- [ ] `ecosystem.config.cjs` usa `18504`.
- [ ] `node 02-deploy-local/verify-public.mjs` responde 200.
