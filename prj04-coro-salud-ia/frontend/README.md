# Frontend — Portal ciudadano y epidemiológico

SPA **Angular 22** Standalone + Signals + Bootstrap 5.3 (sin `zone.js`), con mapa Leaflet/OpenStreetMap
y datos en vivo por Socket.IO. Prompt 2.1 del Manual Maestro.

## Vistas (Documento Maestro §7)

| Ruta | Vista | Qué hace |
| --- | --- | --- |
| `/orientador` | HealthGuideChatView | Chat con el motor multi-agente (`POST /api/ai/dispatch`): banderas rojas, orientación RAG con fuentes, centros e insumos, reporte comunitario |
| `/mapa` | AmbulatoryMapView | Mapa de centros (abierto / emergencia / cerrado), filtros por especialidad, parroquia y tipo, detalle con guardias, horario e inventario |
| `/insumos` | SupplyAvailabilityView | Catálogo y existencias por centro, ordenadas por distancia; se refresca solo con `supply:updated` |
| `/radar` | EpidemicRadarView | Alertas en vivo (`epidemic:alert`), círculos en el mapa, estadísticas 24 h y formulario de reporte anónimo |
| `/verificar/:code` | — | Verificación pública de comprobantes QR de entrega (la abre la cámara del teléfono) |
| `/gestion` | CenterAdminView | Login del personal; guardias e inventario (coordinador/admin), alertas y protocolos RAG (epidemiología/admin) |

## Estructura

```text
frontend/src/
├── app/
│   ├── app.ts / app.config.ts / app.routes.ts   # layout, providers, rutas lazy
│   ├── core/          # api.models, api.service (+ humanError), auth (sesión, interceptor, guard),
│   │                  # realtime (Socket.IO), location, toast, labels (enums → español)
│   ├── shared/        # coro-map (Leaflet), location-bar, toasts
│   └── pages/         # health-guide, ambulatory-map, supply-availability, epidemic-radar, center-admin
├── main.ts
├── index.html
└── styles.css         # tokens de la paleta institucional
```

## Comandos

```powershell
npm install
npm start        # ng serve en 4200 (proxy /api, /socket.io y /uploads → backend en 18504)
npm run build    # producción → ../backend/public (lo sirve Express)
npm test         # pruebas unitarias (Vitest + jsdom); npm run test:coverage para la cobertura
```

Para probar todo junto sin MongoDB: `npm run build` aquí y luego, en `../backend`, `npm run dev:memory`
→ abrir `http://localhost:18504`.

- URL de la API y de Socket.IO: `src/environments/environment.ts` (producción) y `environment.development.ts` (`ng serve`).
- Tema: modo oscuro de alto contraste por defecto (paleta oficial); botón "Modo claro" en la cabecera, guardado en `localStorage`.

## Notas

- La ubicación solo se usa si la persona la comparte (GPS o tocando el mapa) y no se guarda en el navegador.
- La sesión del personal vive en `sessionStorage` (se borra al cerrar la pestaña).
- Las teselas del mapa vienen de OpenStreetMap (requiere internet).
