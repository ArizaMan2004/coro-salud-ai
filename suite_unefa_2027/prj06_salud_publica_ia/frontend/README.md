# Frontend

SPA Angular 20 Standalone + Signals + Bootstrap 5.3.

```text
frontend/
├── src/
│   ├── app/
│   │   ├── app.component.ts
│   │   └── components/     # orientation, facilities, supplies, radar, management
│   │   ├── api.service.ts
│   │   ├── main.ts
│   │   └── styles.css
│   ├── index.html
│   └── styles.css
├── angular.json
├── proxy.conf.json
├── package.json
└── tsconfig*.json
```

## Comandos

```powershell
npm start        # ng serve en 4200 (proxy /api y /socket.io → 3001)
npm run build    # producción → ../backend/public
```

## Reglas

- Componentes standalone, `inject()`, signals y control flow `@if/@for`.
- Tipado estricto de las respuestas de la API.
- Manejar carga, error y estado vacío en cada vista.
