# Diagramas

## Estructura de carpetas

```mermaid
graph TD
  A[suite_unefa_2027] --> B[prj06_salud_publica_ia]
  B --> C[backend]
  B --> D[frontend]
  B --> E[movil]
  B --> F[infra-docs]
  B --> G[context]
  B --> H[skills]
  B --> I[memory]
  C --> C1[api - Express 5 + Zod]
  C --> C2[server - despliegue]
  C --> C3[public - SPA]
```

## Flujo de datos

```mermaid
sequenceDiagram
  participant U as Usuario
  participant W as Angular / Kotlin
  participant A as API Express
  participant M as MongoDB
  participant I as Motor RAG
  U->>W: Consulta o reporte
  W->>A: REST / Socket.IO
  A->>A: Banderas rojas y validación
  A->>M: Recuperar protocolos / guardar vector
  A->>I: Embedding + recuperación
  I-->>A: Protocolos relevantes
  A-->>W: Orientación + descargo
  A-->>W: Alerta del radar (si aplica)
```

## Mapa de módulos del backend

```mermaid
graph LR
  main --> app.module
  app.module --> catalog
  app.module --> orientation
  app.module --> epidemiology
  epidemiology --> radar.gateway
  orientation --> ai-gateway
  catalog --> schemas
  orientation --> schemas
  epidemiology --> schemas
  schemas --> mongo[(MongoDB)]
```
