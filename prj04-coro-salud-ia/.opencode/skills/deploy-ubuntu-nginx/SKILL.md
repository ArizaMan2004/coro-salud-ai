---
name: Deploy Ubuntu + Nginx + PM2
description: Despliegue del proyecto Coro Salud IA en el puerto 18504
---

## Checklist

1. `infra-docs/01-servidor/nginx-pm2/nginx.conf` con `coro-salud-ia.atd-latam.com`.
2. `proxy_pass http://127.0.0.1:18504`.
3. `ecosystem.config.cjs` con `name: prj04-coro-salud-ia`.
4. `npm ci --omit=dev` dentro de `backend/`.
5. `pm2 startOrReload` y `pm2 save`.
6. `curl -s https://coro-salud-ia.atd-latam.com/api/health` responde 200.
7. Respaldo de `db_prj04_coro_salud` y SSL renovado.

## Señales de alerta

- Puerto distinto a 18504.
- `.env` versionado.
- Nginx apuntando a otro subdominio.
