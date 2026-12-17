---
name: Backend Architecture CRUD
description: Arquitectura del backend Express 5 + Zod + Mongoose de Coro Salud IA
---

# Backend Architecture CRUD

## Patrón del proyecto

Backend NestJS 11 sobre Express 5 (`backend/api`), TypeScript estricto, MongoDB con Mongoose.

```text
backend/api/src/
├── main.ts                    # bootstrap, CORS, validación, estáticos
├── app.module.ts              # módulos raíz
├── modules/<dominio>/         # controller + service + dto + module
├── schemas/                   # modelos Mongoose e índices
├── connectors/                # IA y base de datos
├── common/filters/            # manejo global de errores
└── seed/                      # cli.seeder.js + datos iniciales
```

## Reglas

1. **Un módulo por dominio** (`catalog`, `orientation`, `epidemiology`). El controlador solo orquesta; la lógica va en el servicio.
2. **DTOs con `class-validator`** en `dto/`. El `ValidationPipe` global usa `whitelist` y `forbidNonWhitelisted`.
3. **Mongoose:** esquemas tipados en `schemas/index.ts`, índices explícitos (`2dsphere`, únicos, TTL).
4. **Consultas:** escapar texto del usuario con `escapeRegExp`; nunca interpolar en `$where`; proyectar con `.select()`/`.lean()`.
5. **Errores:** lanzar `BadRequestException` / `NotFoundException`; el filtro global da formato uniforme.
6. **Async:** `async/await`; los recursos externos (modelo IA) se envuelven en `try/catch` con fallback seguro.
7. **Seguridad clínica:** validar banderas rojas antes de cualquier escritura.

## Convenciones REST

`GET /api/v1/<recurso>` (lista), `GET /api/v1/<recurso>/:id` (detalle), `POST /api/v1/<recurso>` (alta). Las escrituras administrativas requieren autenticación (pendiente).
