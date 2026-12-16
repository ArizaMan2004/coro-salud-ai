# Testing y Despliegue

## Pruebas

```powershell
npm --prefix backend/api run typecheck   # tsc --noEmit
npm --prefix backend/api test            # Jest: 15 pruebas, 2 suites
npm --prefix frontend run build          # compila Angular hacia backend/public
npm --prefix backend/api run smoke:radar # 5 reportes y espera la alerta Socket.IO
```

- Tests unitarios en `backend/api/src/**/*.spec.ts`.
- Siempre validar typecheck + tests + build antes de entregar.

## Despliegue (Ubuntu, `testing.atd-latam.com:18519`)

1. **Respaldo antes de tocar producción:**
   ```bash
   FECHA=$(date +%Y%m%d_%H%M%S)
   DIR_BACKUP="${PATH_BACKUPS}/${PROJECT_NAME}_${FECHA}"
   mkdir -p "$DIR_BACKUP"
   cp -r "$PATH_TARGET" "$DIR_BACKUP/source"
   mongodump --uri="$MONGO_URI" --out="$DIR_BACKUP/mongodb_dump"
   ```
2. **Build frontend:** `npm --prefix frontend run build` → `backend/public`.
3. **Build backend:** `npm --prefix backend/api run build`.
4. **Sincronizar** por SSH/rsync excluyendo `.env`, `node_modules`, `uploads/`.
5. **Reiniciar con PM2:**
   ```bash
   pm2 reload ecosystem.config.cjs --env production
   pm2 logs coro-salud-api
   ```
6. **Verificar:** `curl https://coro-salud-ia.atd-latam.com/api/health`.

## PM2

`backend/ecosystem.config.cjs` define la app `coro-salud-api` con `cwd: ./api`, `script: dist/main.js` y `API_PORT=18519` en producción.
