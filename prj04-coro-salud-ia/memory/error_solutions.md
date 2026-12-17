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

## 2026-12-16 — Script de estilos que no reemplazaba nada

- **Síntoma:** al convertir `styles.css` a tokens, casi ningún patrón coincidía y el archivo quedó a medias.
- **Causa:** la copia de trabajo tiene finales de línea CRLF (`core.autocrlf`) y los patrones multilínea usaban `\n`.
- **Solución:** se restauró desde Git y se normalizó a LF antes de reemplazar. Regla: en scripts de edición, normalizar `\r\n` y fallar si un patrón no aparece exactamente las veces esperadas.

## 2026-12-16 — Import insertado dentro de otro import

- **Síntoma:** `api.service.ts` quedó con `import { environment }` en medio de un `import type { … }` multilínea.
- **Solución:** mover la línea; para insertar imports, ubicar el final del bloque (`from '…';`), no la primera línea.

## 2026-12-16 — El build de Angular borraba backend/public/.keep

- **Causa:** `deleteOutputPath: true` vacía `backend/public` en cada build.
- **Solución:** script `postbuild` en `frontend/package.json` que recrea `.keep`.

## 2026-12-16 — Regla ProGuard apuntando a un paquete inexistente

- **Síntoma latente:** `-keep class …corosalud.models.**` no protegía nada (los modelos están en `data/`); con `isMinifyEnabled = true` Gson perdería los nombres de campos.
- **Solución:** `-keep class ve.edu.unefa.corosaludia.data.** { *; }`.

## 2026-12-16 — La prueba de "Sin datos verificados" recibía la ayuda general

- **Causa:** una consulta ajena a la salud ("abogado") la enruta el RouterAgent a FUERA_DE_ALCANCE antes de llegar al RAG (comportamiento correcto).
- **Solución:** la prueba usa una consulta de salud sin protocolo que la respalde ("tensión alta y dolor de cabeza", puntaje 0,64).

## 2026-12-16 — El mensaje nuevo se pegaba al anterior en el orientador

- **Síntoma:** tras enviar con Enter, el cuadro conservaba el texto y la siguiente consulta salía como "texto viejo + texto nuevo" (el contador marcaba 0/1000).
- **Causa:** si Enter llega antes de que Angular (zoneless) repinte, el binding `[ngModel]="draft()"` pasa de '' a '' (sin cambio) y nunca escribe en el elemento.
- **Solución:** `send()` limpia también el `<textarea>` (`viewChild`) y Enter usa `form.requestSubmit()` (mismo camino que el botón; respeta la composición de acentos).

## 2026-12-16 — Preguntas de vacunación y embarazo sin respuesta útil

- **Síntoma:** "¿cuándo vacuno a mi bebé?" respondía "no encontré ese insumo" y "¿cada cuánto voy a control?" respondía "no hay centros abiertos".
- **Causa:** el RouterAgent mandaba esas preguntas al buscador de insumos o al localizador, y los protocolos eran de dos párrafos.
- **Solución:** regla de preguntas informativas en `routerAgent.js`, 5 protocolos y pruebas en `tests/vaccination-prenatal.test.js`.

## 2026-12-17 — La alerta del radar fallaba con reportes idénticos

- **Síntoma:** el 5.º reporte con el mismo texto respondía "Algunos datos no cumplen las reglas del sistema" y no se creaba la alerta.
- **Causa:** el coseno de dos vectores iguales dio 1.0000000000000002 (redondeo de punto flotante) y `EpidemicAlert.avgSimilarity` tiene `max: 1`.
- **Solución:** `cosineSimilarity` acota el resultado a [-1, 1]; prueba de regresión con cinco reportes idénticos.

## 2026-12-17 — Modo claro con colores inválidos

- **Síntoma:** la prueba de contraste no encontraba tokens del modo claro (p. ej. `--coro-red-hover`).
- **Causa:** el script que convirtió `styles.css` a tokens reemplazó también los valores del bloque `[data-theme="light"]`, dejando `--coro-x: var(--coro-x)` (valor inválido en CSS).
- **Solución:** bloque claro reescrito con sus valores; `src/app/theme-contrast.spec.ts` mide el contraste AA de ambos temas sobre el CSS real.

## 2026-12-17 — Servidores de desarrollo que seguían vivos

- **Síntoma:** el puerto 18504 respondía con un servidor de horas antes y uno nuevo se reiniciaba en bucle.
- **Causa:** en Windows, detener `npm run dev:memory` no siempre detiene su proceso hijo `node`; además `--watch` reiniciaba al ver cambios en `node_modules`.
- **Solución:** para pruebas de evidencia se arranca `node app.js --memory-db` directamente y se verifica el puerto al terminar.
