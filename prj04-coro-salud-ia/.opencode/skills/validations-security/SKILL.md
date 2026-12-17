---
name: Validaciones y Seguridad
description: Validaciones Zod y reglas de seguridad de datos
---

# Validaciones y Seguridad

## Validación de entrada

- **DTOs** con `class-validator` + `ValidationPipe` global (`transform`, `whitelist`, `forbidNonWhitelisted`).
- **Coordenadas:** orden GeoJSON `[longitud, latitud]`; longitud ∈ [-180, 180], latitud ∈ [-90, 90]. El servicio de epidemiología revalida rangos.
- **Textos:** límites explícitos (orientación 1200, reporte 600, búsqueda 120).
- **Códigos QR:** `^[A-Za-z0-9-]{6,80}$`.
- **ObjectId:** `isValidObjectId` / `@IsMongoId()` antes de consultar.

## Inyección y consultas

- Escapar expresiones regulares construidas con texto del usuario (`escapeRegExp`).
- Proyectar campos (`.select()`), limitar resultados y usar `.lean()` en lecturas.
- No registrar datos personales en logs.

## Cabeceras y transporte

- Helmet no está instalado en NestJS, pero `main.ts` agrega `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy` y HSTS en producción.
- CORS restringido por `WEB_ORIGIN`; `credentials: false`.
- `x-powered-by` deshabilitado.

## Pendientes de seguridad

- Autenticación JWT + refresh tokens (`bcrypt`) y RBAC para escrituras administrativas.
- Rate limiting (`express-rate-limit` o equivalente NestJS) en orientación y reportes.
- Auditoría de cambios y gestión de secretos fuera del repositorio.

## Secretos

`.env*` está ignorado salvo `.env.example`. Nunca subir claves de AI Gateway ni cadenas de MongoDB.
