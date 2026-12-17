# Diagramas

## Estructura de carpetas

```mermaid
graph TD
  A[suite-unefa-2027] --> B[prj04-coro-salud-ia]
  B --> C[backend]
  B --> D[frontend]
  B --> E[mobile]
  B --> F[infra-docs]
  B --> G[memory]
  B --> H[.opencode]
  C --> C1[api - Express 5 + Zod]
  C --> C2[cronjobs - retención lógica]
  C --> C3[public - SPA Angular]
  C --> C4[microservices - MCP y avisos]
```

## Flujo de datos

```mermaid
sequenceDiagram
  participant U as Usuario
  participant W as Angular / Kotlin
  participant A as API Express (18504)
  participant M as MongoDB (db_prj04_coro_salud)
  participant I as Motor RAG
  U->>W: Consulta o reporte
  W->>A: REST / Socket.IO
  A->>A: Banderas rojas y validación Zod
  A->>I: Embedding + recuperación (umbral 0,75)
  I->>M: Fragmentos activos (status=true)
  I-->>A: Protocolos relevantes o "Sin datos verificados"
  A-->>W: Orientación + descargo (aduana ética Zod)
  A-->>W: Alerta del radar (si aplica)
```

## Mapa de módulos del backend

```mermaid
graph LR
  app.js --> server[bin/server.js]
  server --> api[api/index.js]
  server --> cron[cronjobs/retention.cron.js]
  api --> health & auth & users & uploads
  api --> ambulatories & ai & epidemic-alerts
  api --> campaigns & committees & notifications & deliveries
  ai --> rag[ai/rag]
  epidemic-alerts --> radar[radar.service]
  notifications --> channels[microservices/notifications]
  ambulatories & ai & epidemic-alerts & campaigns --> mongo[(MongoDB)]
```
