# Servidor · Coro Salud IA

- Subdominio: `coro-salud-ia.atd-latam.com`
- Puerto: `18504`
- Base: `db_prj04_coro_salud`

## Runbook

1. `bash deploy.sh` desde `infra-docs/01-servidor/nginx-pm2/`.
2. Copiar `nginx.conf` a `/etc/nginx/sites-available/`.
3. `nginx -t && systemctl reload nginx`.
4. `curl -s https://coro-salud-ia.atd-latam.com/api/health`.
5. Revisar `pm2 logs prj04-coro-salud-ia`.
