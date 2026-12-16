# Despliegue

## Entornos

| Entorno | URL | Puerto |
| --- | --- | --- |
| Local | `http://localhost:3001` | 3001 |
| Producción | `https://coro-salud-ia.atd-latam.com` | 18519 |

Servidor: Ubuntu `testing.atd-latam.com`.

## Pasos

1. Respaldo de código y base de datos.
2. `npm --prefix frontend run build` (→ `backend/public`).
3. `npm --prefix backend/api run build`.
4. Sincronizar por SSH/rsync (excluir `.env`, `node_modules`, `uploads`).
5. `pm2 reload ecosystem.config.cjs --env production` desde `backend/`.
6. Verificar `GET https://coro-salud-ia.atd-latam.com/api/health`.

## Variables de entorno (producción)

```env
MONGODB_URI=mongodb://127.0.0.1:27017/coro_salud
API_PORT=18519
WEB_ORIGIN=https://coro-salud-ia.atd-latam.com
LOCAL_EMERGENCY_CONTACTS=911, 171
AI_GATEWAY_API_KEY=***        # opcional: sin ella se usa embedding local
NODE_ENV=production
```

## PM2

`backend/ecosystem.config.cjs` → app `coro-salud-api`, `cwd: ./api`, `script: dist/main.js`.

## Checklist de entrega

- [ ] `typecheck` sin errores
- [ ] 15 tests en verde
- [ ] build Angular y NestJS correctos
- [ ] `.env` fuera del repositorio
- [ ] Respaldo de la base de datos
- [ ] Health check en producción
