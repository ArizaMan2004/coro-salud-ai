# Despliegue

## Entornos

| Entorno | URL | Puerto |
| --- | --- | --- |
| Local | `http://localhost:18504` | 18504 |
| Producción | `https://coro-salud-ia.atd-latam.com` | 18504 (detrás de Nginx) |

Servidor: Ubuntu `testing.atd-latam.com`.

## Pasos

1. Respaldo de código y base de datos.
2. `npm --prefix frontend run build` (→ `backend/public`).
3. `npm --prefix backend ci --omit=dev` (no hay paso de compilación: ESM puro).
4. Sincronizar por SSH/rsync (excluir `.env`, `node_modules`, `uploads`).
5. `pm2 reload ecosystem.config.cjs --env production` desde `backend/`.
6. Verificar `GET https://coro-salud-ia.atd-latam.com/api/health`.

## Variables de entorno (producción)

```env
MONGO_URI=mongodb://127.0.0.1:27017/db_prj04_coro_salud
PORT=18504
CORS_ORIGIN=https://coro-salud-ia.atd-latam.com
JWT_SECRET=***                # obligatorio en producción
LOCAL_EMERGENCY_CONTACTS=911, 171
AI_PROVIDER=local             # o anthropic (requiere AI_API_KEY)
AI_TIMEOUT_MS=30000
AI_MAX_RETRIES=2
RAG_MIN_SCORE=0.75
NODE_ENV=production
```

## PM2

`backend/ecosystem.config.cjs` → app `prj04-coro-salud-ia`, `script: ./app.js`, puerto 18504. Nginx: `nginx.conf` en esta carpeta.

## Checklist de entrega

- [ ] `node infra-docs/02-deploy-local/validar-prj04.mjs` sin errores
- [ ] 72 pruebas del backend en verde
- [ ] build Angular correcto y `npm --prefix backend test` en verde
- [ ] `.env` fuera del repositorio
- [ ] Respaldo de la base de datos
- [ ] Health check en producción
