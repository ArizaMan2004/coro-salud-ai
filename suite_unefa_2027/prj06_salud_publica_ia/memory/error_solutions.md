# Errores y soluciones

## 2026-12-09 — Variable de entorno congelada al importar

- **Síntoma:** `EMERGENCY_CONTACTS` siempre valía el valor por defecto aunque `.env` definiera `LOCAL_EMERGENCY_CONTACTS`.
- **Causa:** la constante se evaluaba al cargar el módulo, antes de que dotenv/ConfigModule cargara el entorno.
- **Solución:** se reemplazó por la función `emergencyContacts()` que lee `process.env` en tiempo de llamada.

## 2026-12-09 — X-Request-ID sobrescrito

- **Síntoma:** se perdía el identificador de correlación enviado por el cliente.
- **Solución:** `RequestIdInterceptor` propaga `x-request-id` (limitado a 200 caracteres) o genera un UUID.

## 2026-12-09 — Logs de error 5xx sin detalle

- **Síntoma:** el filtro global registraba solo el request ID.
- **Solución:** ahora registra `stack`/mensaje de la excepción, sin exponerlo al cliente.

## 2026-12-09 — Ruta de build Angular incorrecta tras la reorganización

- **Síntoma:** `ng build` escribía en `suite_unefa_2027/backend/public` en vez de la carpeta del proyecto.
- **Causa:** `outputPath` relativo mal calculado (`../../backend/public`).
- **Solución:** `frontend` y `backend` son hermanos dentro de `prj06_salud_publica_ia`, por lo que corresponde `../backend/public`.

## 2026-12-09 — Seed colgado ante error

- **Síntoma:** si el seed fallaba, la conexión a MongoDB quedaba abierta.
- **Solución:** el `catch` global ejecuta `disconnect()` antes de terminar.
