# MEMORY.md — Frontend

## Estado (2026-12-16)

- Angular 22.3 Standalone + Signals, sin zone.js, Router con 5 vistas lazy, Bootstrap 5.3, Leaflet 1.9.
- Conectado al backend Express (`/api/ambulatories`, `/api/ai/dispatch`, `/api/epidemic-alerts`, `/api/auth`) y a Socket.IO.
- Build de producción verificado hacia `backend/public` (≈118 kB transferidos en la carga inicial).
- Probado en navegador: orientador (normal y emergencia, escritorio y móvil), mapa, insumos, radar en vivo
  (alerta automática al 5.º reporte), login y consola (guardias, inventario, alertas, protocolos).

- Consola: pestañas "Jornadas" y "Comités y avisos" (bandeja, aviso manual, registro de comités); radar con próximas jornadas.
- Fechas de formularios en hora de Venezuela (UTC−4) sin depender del dispositivo.

- Consola: registro de entregas con comprobante QR imprimible (librería `qrcode`); página pública `/verificar/:code`.

## Pendientes

- Pruebas unitarias / e2e de componentes.
- Carga de protocolos en PDF desde la consola.
- Gestión de usuarios desde la consola (hoy solo por API `/api/users`).
