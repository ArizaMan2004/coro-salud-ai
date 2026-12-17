---
name: Manejo de Errores y UX Humana
description: Errores legibles en backend, Angular y Kotlin
---

# Manejo de Errores y UX Humana

## Backend

- Excepciones de dominio: `BadRequestException`, `NotFoundException`, `UnauthorizedException`, `ForbiddenException`.
- Filtro global `HttpExceptionFilter`: responde `{ statusCode, message, path, timestamp, requestId }`.
- Los errores 5xx se registran con stack; nunca se expone el detalle interno al cliente.
- `X-Request-ID` se propaga si el cliente lo envía; si no, se genera un UUID.

## Frontend Angular

- Cada vista maneja `loading`, `error` y vacío.
- Mensajes en español, accionables y sin tecnicismos: qué pasó y qué puede hacer la persona.
- Para alertas: `role="alert"` / `role="status"` con `aria-live`.
- No mostrar stack traces ni mensajes HTTP crudos.

## Móvil Kotlin

- Mapear códigos HTTP y errores de red a mensajes legibles.
- Mostrar Snackbar con acción de reintento.
- Mantener el descargo ético y la derivación de emergencia visibles.

## Regla clínica

Ante una falla del modelo o del RAG, la respuesta por defecto es el **fallback seguro** (no responder de más) y, si hay señales críticas, la derivación de emergencia.
