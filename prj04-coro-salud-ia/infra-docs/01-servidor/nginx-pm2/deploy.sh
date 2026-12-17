#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/../../.."

echo "[deploy] prj04-coro-salud-ia · puerto 18504"
npm ci --omit=dev --prefix backend
pm2 startOrReload infra-docs/01-servidor/nginx-pm2/ecosystem.config.cjs
pm2 save
echo "[deploy] listo. Verifica https://coro-salud-ia.atd-latam.com/api/health"
