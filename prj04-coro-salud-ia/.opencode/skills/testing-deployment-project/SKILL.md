---
name: Testing y Despliegue
description: Pruebas y despliegue del proyecto Coro Salud IA (prj04, puerto 18504)
---

# Testing y Despliegue

## Pruebas

```powershell
npm --prefix backend test                  # node:test + supertest + MongoDB en memoria (72 pruebas)
npm --prefix frontend test                 # Vitest + jsdom (46 pruebas, incluye contraste AA)
npm --prefix frontend run build            # compila Angular hacia backend/public
node infra-docs/02-deploy-local/validar-prj04.mjs   # estructura, puerto, base y políticas oficiales
cd mobile; .\gradlew.bat testDebugUnitTest assembleDebug   # JDK 17
```

- Pruebas del backend en `backend/tests/*.test.js`; `policies.test.js` cubre las políticas de la cátedra.
- Siempre validar pruebas + build antes de entregar.

## Despliegue (Ubuntu, `coro-salud-ia.atd-latam.com` → puerto 18504)

1. **Respaldo antes de tocar producción:**
   ```bash
   FECHA=$(date +%Y%m%d_%H%M%S)
   DIR_BACKUP="${PATH_BACKUPS}/${PROJECT_NAME}_${FECHA}"
   mkdir -p "$DIR_BACKUP"
   cp -r "$PATH_TARGET" "$DIR_BACKUP/source"
   mongodump --uri="$MONGO_URI" --out="$DIR_BACKUP/mongodb_dump"
   ```
2. **Build frontend:** `npm --prefix frontend run build` → `backend/public`.
3. **Sincronizar** por SSH/rsync excluyendo `.env`, `node_modules`, `uploads/`.
4. **Dependencias:** `npm --prefix backend ci --omit=dev`.
5. **Reiniciar con PM2:**
   ```bash
   pm2 reload ecosystem.config.cjs --env production
   pm2 logs prj04-coro-salud-ia
   ```
6. **Verificar:** `curl https://coro-salud-ia.atd-latam.com/api/health` (debe mostrar `port: 18504` y `db_prj04_coro_salud`).

## PM2 y Nginx

- `backend/ecosystem.config.cjs` (y `infra-docs/01-servidor/nginx-pm2/ecosystem.config.cjs`) definen la app `prj04-coro-salud-ia` con `script: ./app.js` y `PORT=18504`.
- `infra-docs/01-servidor/nginx-pm2/nginx.conf` publica el subdominio con proxy a `127.0.0.1:18504` (incluye WebSocket para Socket.IO).
