# Documento principal del proyecto

**Coro Salud IA** · `prj04-coro-salud-ia`
UNEFA Núcleo Falcón · Sede Coro · Inteligencia Artificial (ESI-31153) · Semestre 2-2026
Docente director: Ing. Leonel Antonio Córdova
Grupo: Coro Salud Pública IA · Integrantes: Emmanuel Quevedo, Jefferson Raffer, Jesús Alberto Ariza Loyo
Versión del documento: 1.0 · Fecha: 17 de diciembre de 2026

---

## 1. Resumen

Coro Salud IA es una plataforma cívico-sanitaria de **orientación preventiva**, **disponibilidad de guardias e insumos** y **vigilancia epidemiológica comunitaria** para el Municipio Miranda (Coro) y el eje Coro – La Vela, estado Falcón. Integra un orientador conversacional con un **motor multi-agente** y **RAG** (recuperación aumentada) sobre protocolos de atención primaria, un **radar** que detecta agrupamientos de síntomas reportados por la comunidad, un **conector MCP** que avisa a los comités de salud y una **aplicación móvil** que ubica el centro abierto más cercano y verifica comprobantes QR de entrega de insumos.

El sistema **no diagnostica ni receta**: toda respuesta pasa por una aduana ética (Zod) y lleva un descargo; los signos de alarma se derivan a emergencia antes de consultar cualquier modelo.

| Ficha | |
|---|---|
| Carpeta | `prj04-coro-salud-ia` |
| Puerto | 18504 |
| Base de datos | `db_prj04_coro_salud` (MongoDB) |
| Subdominio | `coro-salud-ia.atd-latam.com` |
| Paquete Android | `ve.edu.unefa.corosaludia` |
| Repositorio | `ArizaMan2004/coro-salud-ai` (carpeta `prj04-coro-salud-ia/`) |

## 2. Problemática

En las parroquias Santa Ana, San Antonio, San Gabriel y Guzmán Guillermo de Coro, y en La Vela de Coro, la población y el personal de salud enfrentan tres cuellos de botella (Documento Maestro, §2):

1. **Desconocimiento de guardias e insumos por ambulatorio.** Las personas recorren varios centros buscando pediatría de guardia, nebulizaciones, suero antiofídico, toxoide tetánico o medicamentos crónicos, sin un canal actualizado.
2. **Saturación de la emergencia hospitalaria.** Sin orientación preventiva clara, cuadros leves terminan en la emergencia del Hospital Universitario Dr. Alfredo Van Grieken en lugar de resolverse en el ambulatorio.
3. **Respuesta tardía ante brotes.** No hay un mecanismo que agrupe reportes comunitarios de síntomas similares por sector, lo que retrasa las jornadas de fumigación y vacunación.

## 3. Objetivos

**Objetivo general.** Desarrollar una plataforma cívico-sanitaria integral (Angular 22 + Node.js 26 + Express 5 + Mongoose + Kotlin) con motor RAG, validación estricta Zod y orquestación multi-agente, alimentada con protocolos de atención primaria, guardias e inventarios de la red ambulatoria de Coro, para orientar a la población y optimizar la gestión epidemiológica local.

| Objetivo específico | Estado | Evidencia |
|---|---|---|
| **OE1** Modelado sanitario y base vectorial RAG (GeoJSON, guardias, insumos, protocolos con embeddings, reportes anónimos) | Cumplido | 13 modelos Mongoose con `status` y `timestamps`; índices `2dsphere` |
| **OE2** Backend REST y motor multi-agente con Zod, búsqueda semántica y tiempo real | Cumplido | 45 endpoints, aduana ética, RAG con umbral 0,75, Socket.IO; 72 pruebas |
| **OE3** Portal web Angular 22 (orientador, mapa, insumos, radar, consola) | Cumplido | SPA Standalone + Signals, modo oscuro AA; 46 pruebas |
| **OE4** App móvil Kotlin con GPS, jornadas y lector QR | Cumplido (pendiente prueba en teléfono real) | APK de depuración; 8 pruebas + 5 de contrato |
| **OE5** Conector MCP de jornadas y alertas por parroquia | Cumplido | Servidor MCP con 10 herramientas; avisos por Telegram, correo o webhook |

## 4. Alcance

**Incluye:** orientación preventiva con RAG y banderas rojas; mapa de 8 centros de la red (demostración) con guardias y horarios; inventario de insumos por centro con estado calculado por el servidor; reportes comunitarios anónimos y alertas automáticas; jornadas preventivas y avisos a comités; comprobantes QR de entrega; consola con roles (coordinación de ambulatorio, epidemiología, administración); app Android ciudadana.

**No incluye:** diagnóstico, prescripción ni dosificación; historia clínica; datos personales de pacientes; teleconsulta. Los centros, horarios y protocolos cargados son **de demostración** y deben reemplazarse por los oficiales del MPPS antes de producción.

## 5. Solución

| Vista | Para quién | Qué resuelve |
|---|---|---|
| Orientador | Ciudadanía | Describe síntomas o pregunta; recibe orientación con fuentes, centros recomendados o derivación a emergencia |
| Mapa y guardias | Ciudadanía | Centros abiertos ahora, guardias activas, filtro por especialidad y parroquia |
| Insumos y vacunas | Ciudadanía | Dónde hay un insumo, con estado (disponible, pocas unidades, agotado) |
| Radar epidemiológico | Ciudadanía y epidemiología | Reporte anónimo y alertas en vivo por parroquia |
| Verificar comprobante | Ciudadanía | Valida el QR de una entrega de insumo |
| Consola de centros | Personal autorizado | Guardias, inventario, entregas QR, jornadas, alertas, comités, protocolos |
| App Android | Ciudadanía | Centro abierto más cercano por GPS, orientador, jornadas, radar, lector QR |

## 6. Principios de diseño

1. **Seguridad clínica primero.** Banderas rojas (15) antes de cualquier IA; aduana Zod que bloquea dosis, frecuencias, indicaciones de fármacos y diagnósticos; descargo obligatorio.
2. **Veracidad.** El orientador solo responde con protocolos cargados; por debajo de un puntaje de 0,75 responde "Sin datos verificados".
3. **Privacidad.** No se guarda el texto del ciudadano; la ubicación se redondea a ~100 m; los reportes se archivan a los 7 días sin sus detalles; las entregas no registran a la persona.
4. **Sin borrado físico.** Toda baja es lógica (`status: false`), con trazabilidad.
5. **Accesibilidad.** Modo oscuro de alto contraste por defecto (contraste ≥ 4,5:1 verificado con pruebas), estados de carga, vacío, error y éxito.

## 7. Tecnología

Node.js 26 ESM · Express 5 · Zod 4 · MongoDB + Mongoose 9 · Socket.IO 4.8 · JWT + bcrypt · Angular 22 (Standalone, Signals, zoneless) · Bootstrap 5.3 · Leaflet · Kotlin + Jetpack Compose + Retrofit · Model Context Protocol · Claude (opcional, con respaldo local). Detalle en *Arquitectura y modelo de datos*.

## 8. Equipo y roles

Roles definidos en el Documento Maestro (§9), distribuidos entre los integrantes del grupo:

| Rol | Responsabilidad |
|---|---|
| Backend & RAG Health Lead | API Express 5, modelos Mongoose GeoJSON, motor multi-agente y reglas de triaje seguro con Zod |
| Frontend & UX Civic Health | Componentes Angular 22, Signals, mapa parroquial y radar |
| Mobile Kotlin & MCP | App Android (GPS, QR) y conector MCP de jornadas |
| QA, curaduría sanitaria y DevOps | Protocolos y directorio de centros, pruebas de seguridad ética, despliegue PM2/Nginx |

## 9. Metodología

Desarrollo asistido por agentes de IA de programación ("vibe coding"), guiado por el Manual Maestro de Prompts (fases 0.1 a 4.1) y por el protocolo de la suite: `AGENTS.md` como contrato del proyecto, memoria por capa (`memory/backend.md`, `frontend.md`, `mobile.md`), registro de decisiones y errores, y validación automática (`validar-puertos.mjs`, pruebas y políticas). Cada cambio se prueba, se registra en la memoria y se versiona con commits convencionales.

## 10. Estado y verificación (17/12/2026)

| Capa | Verificación |
|---|---|
| Backend | 72/72 pruebas, cobertura de líneas 92,7 %; colección Postman 54 peticiones / 110 aserciones sin fallas |
| Frontend | 46/46 pruebas (servicios, interceptor JWT, orientador, contraste AA en ambos temas); build de producción |
| Móvil | 8 pruebas de la capa de datos + 5 de contrato contra la API; APK de depuración |
| Estructura | Validador oficial de la suite en verde; ZIP verificado desde cero |

**Pendiente:** despliegue en el subdominio asignado, validación del contenido con el MPPS, prueba de la app en un teléfono real y firma del APK.

## 11. Documentos relacionados

- *Estudio o investigación* · *Requerimientos y casos de uso* · *Arquitectura y modelo de datos* · *Planificación y riesgos*
- Contratos de la API: `infra-docs/00-global/contratos-dominios/API-CONTRATOS.md` y colección Postman en la misma carpeta.
- Reglas de negocio: `infra-docs/00-global/REGLAS-NEGOCIO.md`.
