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

## 2026-12-16 — Falso positivo de la regla de diagnóstico

- **Síntoma:** la respuesta "Lo más seguro es que un profesional te evalúe" era bloqueada como diagnóstico.
- **Causa:** el patrón `DIAGNOSTICO` incluía "seguro es".
- **Solución:** se cambió por "seguro que es" / "seguramente es" y se reformuló el mensaje.

## 2026-12-16 — "Me duele el pecho" no disparaba la bandera roja

- **Síntoma:** solo se detectaba "dolor en el pecho".
- **Solución:** patrón adicional `(duele|dolor|punzada|opresion|presion...) .{0,25} (pecho|torax|corazon)`.

## 2026-12-16 — "Dónde hay pediatra" se enrutaba como búsqueda de insumo

- **Causa:** la expresión genérica "dónde hay" bastaba para la intención `BUSCAR_INSUMO`.
- **Solución:** la intención de insumo exige nombrar un insumo (vacuna, suero, nebulización, insulina...).

## 2026-12-16 — Radar sin alertar con reportes equivalentes

- **Síntoma:** "dolor de cabeza y de ojos" no se reconocía como dolor ocular y "mi hija" bajaba la similitud.
- **Solución:** más frases para `dolor_ocular`; los conceptos de contexto (niños, embarazo, vacuna, nebulización) pesan como una palabra y no como un síntoma.

## 2026-12-16 — Negación tratada como instrucción

- **Síntoma:** "no deben suspender ni modificar un tratamiento" era bloqueado como `SUSPENDER_TRATAMIENTO`.
- **Solución:** *lookbehind* que ignora el verbo cuando va precedido de "no debe(n)" o "ni".

## 2026-12-16 — Hora de las jornadas desplazada según el dispositivo

- **Síntoma:** una jornada cargada a las 08:00 se mostraba a las 09:00.
- **Causa:** los campos `datetime-local` se interpretaban en la zona horaria del navegador (UTC−5 en la máquina de pruebas) y se mostraban en hora de Venezuela (UTC−4).
- **Solución:** `vetInputToIso` / `isoToVetInput` (frontend `core/labels.ts`) interpretan y muestran siempre en UTC−4, en jornadas y guardias.
