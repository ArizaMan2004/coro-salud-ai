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
3. `npm --prefix backend ci --omit=dev` (no hay paso de compilación: ESM puro).
4. Sincronizar por SSH/rsync (excluir `.env`, `node_modules`, `uploads`).
5. `pm2 reload ecosystem.config.cjs --env production` desde `backend/`.
6. Verificar `GET https://coro-salud-ia.atd-latam.com/api/health`.

## Variables de entorno (producción)

```env
MONGO_URI=mongodb://127.0.0.1:27017/db_coro_salud_ia
PORT=18519
CORS_ORIGINS=https://coro-salud-ia.atd-latam.com
JWT_SECRET=***                # obligatorio en producción
LOCAL_EMERGENCY_CONTACTS=911, 171
LLM_PROVIDER=local            # o anthropic (requiere ANTHROPIC_API_KEY)
NODE_ENV=production
```

## PM2

`backend/ecosystem.config.cjs` → app `coro-salud-ia`, `script: ./index.js`, puerto 18519.

## Checklist de entrega

- [ ] `typecheck` sin errores
- [ ] 15 tests en verde
- [ ] build Angular correcto y `npm --prefix backend test` en verde
- [ ] `.env` fuera del repositorio
- [ ] Respaldo de la base de datos
- [ ] Health check en producción
