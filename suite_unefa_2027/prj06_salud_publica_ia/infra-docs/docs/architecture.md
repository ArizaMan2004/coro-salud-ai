# Arquitectura del sistema

## Vista general

```text
Usuario web / móvil
        │ HTTPS
        ▼
┌─────────────────────────────────────────────┐
│ backend  (Express 5 ESM + Zod + Socket.IO)   │
│  ├── /api/ambulatories  (centros, insumos)   │
│  ├── /api/ai/dispatch   (multi-agente + RAG) │
│  ├── /api/epidemic-alerts (radar)            │
│  ├── /api/auth, /api/users (JWT + roles)     │
│  └── Socket.IO  (epidemic:*, supply:*)      │
│         │                                    │
│         ├── MongoDB (Mongoose, 2dsphere, TTL)│
│         └── Embeddings locales / Claude opc. │
└─────────────────────────────────────────────┘
        │ sirve estáticos
        ▼
backend/public  ← build de frontend (Angular)
```

## Capas

- **Frontend (Angular 22):** SPA standalone + signals, 5 vistas (orientador, mapa Leaflet, insumos, radar, consola). Consume REST y Socket.IO.
- **Backend (Express 5 + Zod):** validación, reglas de seguridad clínica, RAG, radar y persistencia.
- **Datos (MongoDB):** `ambulatories`, `supplies`, `supplystocks`, `protocoldocuments`/`protocolchunks`, `communityreports` (TTL 7 días), `epidemicalerts`, `users`, `dispatchlogs`.
- **Móvil (Kotlin):** cliente Android MVVM que consume la misma API.
- **IA:** banderas rojas deterministas → enrutador → agentes; embeddings locales deterministas y Claude opcional; aduana Zod ética en la salida.

## Flujo del orientador

1. DTO valida `text` (1–1200).
2. `RED_FLAGS` → respuesta de emergencia (sin modelo ni escritura).
3. `MEDICAL_ACTION` → bloqueo responsable.
4. Embedding → recuperación vectorial o híbrida de protocolos aprobados.
5. Si hay credencial de IA, generación RAG; si no, respuesta extractiva local.
6. Filtro de seguridad sobre la respuesta → fallback seguro si falla.
