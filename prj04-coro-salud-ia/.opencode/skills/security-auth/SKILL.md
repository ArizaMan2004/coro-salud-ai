---
name: Autenticación y Seguridad
description: Autenticación JWT, roles y seguridad del backend de Coro Salud IA
---

# Autenticación y Seguridad

## Estado actual

No hay autenticación en la API. Las lecturas y el envío de reportes son públicos y anónimos; las escrituras administrativas están deshabilitadas.

## Implementación prevista

1. **Usuarios:** colección `users` con `email` único, `passwordHash` (`bcrypt`, costo ≥ 10), `roles[]` y `active`.
2. **JWT:** access token corto (15 min) + refresh token rotativo persistido (hash) con revocación.
3. **RBAC:** `ciudadano`, `operador`, `admin`. Guardas por rol en endpoints de escritura.
4. **Login web y móvil:** el mismo endpoint, tokens almacenados de forma segura (cookie `httpOnly` + `secure` en web; EncryptedSharedPreferences/DataStore en Android).
5. **Protección:** rate limit en login, bloqueo temporal por intentos, validación de origen y HTTPS obligatorio.
6. **Auditoría:** registrar actor, acción y recurso (sin datos clínicos sensibles).

## Reglas

- Nunca devolver `passwordHash` ni tokens en logs.
- Contraseñas con longitud mínima y verificación contra listas comunes.
- Las rutas de administración requieren `@UseGuards(JwtAuthGuard, RolesGuard)`.
- Toda decisión de seguridad se documenta en `memory/architecture_decisions.md`.
