# Planificación y riesgos

**Coro Salud IA** · `prj04-coro-salud-ia` · UNEFA Núcleo Falcón · Inteligencia Artificial (ESI-31153)
Grupo Coro Salud Pública IA · Versión 1.0 · 17 de diciembre de 2026

---

## 1. Cortes de evaluación

Cada corte vale 20 % de la nota de la materia (Guía del estudiante, Semana 7):

| Corte | Fecha | Alcance | Estado |
|---|---|---|---|
| P1 · Backend y persistencia | 12/12/2026 | API, modelos, documentación inicial | Entrega parcial en el portal (repositorio y README); evidencias completas preparadas el 17/12/2026 |
| P2 · Full Stack | 27/01/2027 | Backend + Angular + evidencias de pruebas y capturas | Código y evidencias listos; falta despliegue |
| P3 · Streaming + automatización | 17/02/2027 | Tiempo real y flujos automáticos | Tiempo real (Socket.IO) y avisos automáticos ya implementados; ampliaciones planificadas |
| P4 · Final desplegado | 10/03/2027 | Sistema en producción, app móvil, video y documento final | App compilada; falta firma, prueba en teléfono y despliegue |

## 2. Fases según el Manual Maestro de Prompts

| Fase | Contenido | Fecha real | Evidencia (commit) |
|---|---|---|---|
| 0.1 PLAN | Contexto del sistema, reglas de negocio, contratos | 16/12/2026 | `infra-docs/00-global/` |
| 1.1 Backend | API Express 5 + Zod, motor multi-agente RAG, radar | 16/12/2026 | Backend Express 5 ESM + Zod (Prompt 1.1) |
| 2.1 Frontend | Portal Angular 22 y consola | 16/12/2026 | Frontend Angular 22 (Prompt 2.1) |
| 3.1 MCP | Conector MCP y avisos a comités | 16/12/2026 | Conector MCP y avisos (Prompt 3.1) |
| 4.1 Móvil | App Kotlin y comprobantes QR | 16/12/2026 | App Android Kotlin (Prompt 4.1) |
| Alineación | Estructura oficial prj04, políticas de la cátedra | 16/12/2026 | `refactor: estructura y políticas oficiales…` |
| Contenido | Protocolos de vacunación y control prenatal | 16/12/2026 | `feat: protocolos de vacunación…` |
| Evidencias | Pruebas del frontend, Postman, capturas, documentos | 17/12/2026 | Este documento |

## 3. Plan por corte

### P2 · Full Stack (hasta el 27/01/2027)

| Tarea | Responsable (rol) | Dependencia |
|---|---|---|
| Dar acceso al repositorio (público o docente como colaborador) y fusionar el PR a `main` | Equipo | Decisión del grupo |
| Desplegar backend y portal en `coro-salud-ia.atd-latam.com` (una sola URL) | DevOps | Acceso al servidor del docente |
| Subir evidencias: repositorios, URL, Postman, capturas, pruebas del frontend, README y build, ZIP | Equipo | Despliegue para las URL |
| Revisar textos de los protocolos con personal de salud | Curaduría sanitaria | Disponibilidad del personal |

### P3 · Streaming + automatización (hasta el 17/02/2027)

| Tarea propuesta | Responsable (rol) |
|---|---|
| Respuesta del orientador en *streaming* (texto progresivo) | Backend + Frontend |
| Recordatorio automático a los comités el día previo a cada jornada | Backend (cronjobs) |
| Resumen diario de alertas y reportes para epidemiología | Backend + MCP |
| Reintento automático programado de avisos fallidos | Backend |
| Tablero en vivo de inventario por parroquia | Frontend |

### P4 · Final desplegado (hasta el 10/03/2027)

| Tarea | Responsable (rol) |
|---|---|
| Sistema estable en producción con respaldo programado (`mongodump`) | DevOps |
| Prueba de la app en teléfonos del equipo; APK firmado y publicado con `version.json` (+2 a la nota final) | Móvil |
| Video de ejecución de la app | Móvil |
| Documento final (el manual de usuario ya está listo: `infra-docs/03-manuales-usuario`, 17/12/2026) | Equipo |
| Reemplazar centros y protocolos de demostración por los oficiales del MPPS | Curaduría sanitaria |

## 4. Roles

El grupo tiene tres integrantes (Emmanuel Quevedo, Jefferson Raffer, Jesús Alberto Ariza Loyo) y cubre los cuatro roles del Documento Maestro: Backend & RAG, Frontend & UX, Móvil & MCP, y QA/curaduría sanitaria/DevOps. Las tareas de QA y curaduría se comparten entre todos.

## 5. Matriz de riesgos

Probabilidad e impacto: Baja / Media / Alta.

| ID | Riesgo | Prob. | Impacto | Mitigación | Estado |
|---|---|---|---|---|---|
| R1 | No contar con acceso al servidor para desplegar en el subdominio | Alta | Alto | Solicitar acceso al docente; `deploy.sh`, `nginx.conf` y PM2 listos; una sola URL sirve API y portal | Abierto |
| R2 | El repositorio es privado y el docente no puede revisarlo | Alta | Alto | Hacerlo público o agregar al docente como colaborador; actualizar el enlace del P1 | Abierto |
| R3 | Centros y protocolos de demostración tomados como oficiales | Alta | Alto | Todo contenido demo está marcado; curaduría con el MPPS antes de producción | Abierto |
| R4 | Orientación incorrecta o peligrosa | Media | Muy alto | 15 banderas rojas, aduana Zod, umbral RAG 0,75, descargo; banco de preguntas de prueba que crece con cada falla encontrada | Mitigado (en seguimiento) |
| R5 | Falsas alarmas o brotes no detectados por el radar | Media | Medio | Alertas preventivas con validación humana; ajustar umbrales con datos reales | Mitigado |
| R6 | Caída o cambio del proveedor de IA externo | Media | Medio | Proveedor local por defecto; timeout, máximo 2 reintentos y respaldo local | Mitigado |
| R7 | Costos de IA no controlados | Baja | Medio | Registro de tokens y costo por llamada; IA externa opcional | Mitigado |
| R8 | Exposición de datos de salud | Media | Alto | Sin texto del ciudadano, ubicación redondeada, archivo a 7 días, comprobantes sin datos personales | Mitigado |
| R9 | Conectividad limitada de la población | Media | Medio | Portal liviano (~120 kB de carga inicial), app nativa, funcionamiento sin servicios externos | Mitigado |
| R10 | App no probada en un teléfono real | Alta | Medio | Pruebas de contrato contra la API; prueba en dispositivos del equipo antes de P4 | Abierto |
| R11 | Evidencias incompletas en un corte (como en P1) | Alta | Alto | Lista de evidencias por corte del portal; ZIP y validador oficial antes de subir | En curso |
| R12 | Disponibilidad desigual del equipo | Media | Medio | `AGENTS.md`, memoria por capa y commits pequeños para que cualquiera continúe | Mitigado |
| R13 | Pérdida de datos al actualizar el servidor | Baja | Alto | Respaldo de código y base antes de cada despliegue; borrado lógico | Mitigado |

## 6. Seguimiento

- Antes de cada corte: `npm test` (backend), `npm test` (frontend), pruebas de la app, colección Postman y `validar-prj04.mjs` en verde.
- Cada cambio se registra en `memory/` (bitácora por capa, decisiones y errores resueltos).
- Los riesgos abiertos se revisan al inicio de cada semana y se actualiza su estado en este documento.
