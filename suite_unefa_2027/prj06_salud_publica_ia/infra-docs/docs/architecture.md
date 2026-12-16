# Arquitectura del sistema

## Vista general

```text
Usuario web / móvil
        │ HTTPS
        ▼
┌─────────────────────────────────────────────┐
│ backend  (Express 5 ESM + Zod + Socket.IO)   │
│  ├── /api/v1/catalog   (centros, insumos, QR)│
│  ├── /api/v1/orientation (RAG + safety)      │
│  ├── /api/v1/reports   (radar comunitario)   │
│  └── Socket.IO  /radar                      │
│         │                                    │
│         ├── MongoDB (Mongoose, 2dsphere, TTL)│
│         └── AI Gateway / embedding local     │
└─────────────────────────────────────────────┘
        │ sirve estáticos
        ▼
backend/public  ← build de frontend (Angular)
```

## Capas

- **Frontend (Angular):** SPA con componentes standalone y signals. Consume REST y Socket.IO.
- **Backend (Express 5 + Zod):** validación, reglas de seguridad clínica, RAG, radar y persistencia.
- **Datos (MongoDB):** `facilities`, `supplies`, `protocols` y `communityreports` (TTL 7 días).
- **Móvil (Kotlin):** cliente Android MVVM que consume la misma API.
- **IA:** embeddings remotos (AI Gateway) con fallback local determinista; recuperación híbrida coseno + léxica.

## Flujo del orientador

1. DTO valida `text` (1–1200).
2. `RED_FLAGS` → respuesta de emergencia (sin modelo ni escritura).
3. `MEDICAL_ACTION` → bloqueo responsable.
4. Embedding → recuperación vectorial o híbrida de protocolos aprobados.
5. Si hay credencial de IA, generación RAG; si no, respuesta extractiva local.
6. Filtro de seguridad sobre la respuesta → fallback seguro si falla.
