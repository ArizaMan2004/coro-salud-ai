# MEMORY.md — Frontend

## Estado

- Angular 20 Standalone + Signals + Bootstrap 5.3.
- Componentes: orientador, centros/guardias, insumos/vacunas, radar en vivo y gestión.
- `api.service.ts` centraliza HTTP tipado y Socket.IO (`/radar`).
- Build verificado hacia `backend/public`.

## Pendientes

- Actualizar Angular 20 → 22 (stack oficial).
- Añadir filtro por centro en insumos.
- Pruebas unitarias de componentes.
