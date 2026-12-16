# Backend

API y servidor de Coro Salud Pública IA.

```text
backend/
├── api/       # Proyecto NestJS 11 sobre Express 5 (src, dist, tests, seeders)
├── server/    # Scripts de arranque y operación (dev-stack, start-stack)
├── public/    # Build de la SPA Angular servida por la API
├── uploads/   # Archivos dinámicos: imágenes, documentos y APKs
├── ecosystem.config.cjs
└── README.md
```

## Comandos (desde `backend/api`)

```powershell
npm run typecheck
npm test
npm run seed
npm run start:dev
npm run build
npm run start:prod
```

## Servidor

- `API_PORT` (3001 local, 18519 producción).
- La SPA se sirve desde `backend/public`.
- Socket.IO en el namespace `/radar`.
- PM2: `backend/ecosystem.config.cjs`.

## Móvil

Los APK se publican en `uploads/apks/` junto a `version.json`.
