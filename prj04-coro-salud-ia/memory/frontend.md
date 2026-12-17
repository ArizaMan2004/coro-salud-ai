# memory/frontend.md · Coro Salud IA

## Frontend · Angular 22 Standalone + Signals + Bootstrap 5.3

Bitácora técnica de la capa. Cada cambio termina con una viñeta fechada.

## Bitácora

- 2026-12-08 · frontend · Se creó el esqueleto del proyecto 04 (suite-unefa-2027).
- 2026-12-16 · frontend · Angular 22.3 Standalone + Signals sin zone.js; 5 vistas lazy (orientador, mapa, insumos, radar, consola) + `/verificar/:code`; Leaflet 1.9 y Socket.IO.
- 2026-12-16 · frontend · Consola con login JWT: guardias, inventario, alertas, protocolos, jornadas, comités y avisos, comprobantes QR imprimibles.
- 2026-12-16 · frontend · Fechas de formularios en hora de Venezuela (UTC−4) sin depender del dispositivo.
- 2026-12-16 · frontend · URL de la API y de Socket.IO desde `src/environments/` (development con proxy a 18504).
- 2026-12-16 · frontend · Modo oscuro de alto contraste por defecto con la paleta oficial (#0b0f14, #161d26, #e8eef5, #2f81f7, #f85149); modo claro opcional guardado en localStorage (`ThemeService`); mapa atenuado y ventanas de Leaflet con la paleta.
- 2026-12-16 · frontend · Campos renombrados según la API (`alertState`, `stockState`, `campaignState`, `deliveryState`, `notificationState`, `guardState`, `status` booleano) y errores `{ message, code }`.
- 2026-12-16 · frontend · Build de producción verificado (≈120 kB transferidos en la carga inicial) y revisión visual en ambos temas sin errores de consola.
- 2026-12-16 · frontend · Orientador: el cuadro de texto no se vaciaba al enviar con Enter si el texto llegaba justo antes (el siguiente mensaje se pegaba al anterior); ahora se limpia el elemento y Enter usa el mismo envío del formulario.
- 2026-12-17 · frontend · Pruebas unitarias con `@angular/build:unit-test` + Vitest + jsdom (`npm test`, `npm run test:coverage`): ApiService y `humanError`, AuthService e interceptor JWT, ThemeService, orientador (Enter limpia el cuadro, sin doble envío, errores legibles), utilidades de hora VE y contraste AA de ambos temas. 46/46.
- 2026-12-17 · frontend · Fix del modo claro: 17 tokens se referenciaban a sí mismos (`--x: var(--x)`) tras la conversión a tokens; se restauraron sus valores y el teal pasó a #0F766E para cumplir 4,5:1.

- 2026-12-17 · docs · Manual de usuario con 17 capturas reales (web en escritorio, consola por pestaña, modo claro) y sección de la app Android; textos de botones tomados de las plantillas.

## Componentes

- `core/` — `api.service` (+ `humanError`), `auth.service` (interceptor JWT), `realtime.service` (Socket.IO), `theme.service`, `location.service`, `toast.service`, `labels`.
- `shared/` — `coro-map` (Leaflet), `toasts`.
- `pages/` — `health-guide`, `ambulatory-map`, `supply-availability`, `epidemic-radar`, `center-admin/*`, `verify`.

## Estados de interfaz

- Cargando, vacío, error (mensaje + sugerencia), éxito (toast) y deshabilitado (`opacity .55`, `cursor: not-allowed`) en todas las vistas.

## Diseño

- Tokens CSS `--coro-*` para ambos temas; contraste de texto ≥ 4,5:1 (texto oscuro #0b0f14 sobre primario, acento y peligro en modo oscuro).
- El QR siempre sobre fondo blanco para que lo lea cualquier cámara.

## Pendientes

- Pruebas unitarias / e2e de componentes.
- Carga de protocolos en PDF y gestión de usuarios desde la consola.
