# Requerimientos y casos de uso

**Coro Salud IA** · `prj04-coro-salud-ia` · UNEFA Núcleo Falcón · Inteligencia Artificial (ESI-31153)
Grupo Coro Salud Pública IA · Versión 1.0 · 17 de diciembre de 2026

---

## 1. Actores

| Actor | Descripción | Autenticación |
|---|---|---|
| **Ciudadano** | Persona de Coro o La Vela que busca orientación, un centro abierto, un insumo, o reporta síntomas en su comunidad | Anónimo (sin cuenta) |
| **Coordinador de ambulatorio** | Personal de un centro: publica guardias, inventario y entregas de **su** centro; programa jornadas de su centro | JWT, rol `coordinador_ambulatorio` |
| **Epidemiólogo** | Gestiona alertas del radar, jornadas, avisos a comités y protocolos RAG | JWT, rol `epidemiologo` |
| **Administrador** | Todo lo anterior, más usuarios, centros, catálogo de insumos y comités | JWT, rol `admin` |
| **Comité de salud** | Recibe avisos por parroquia (Telegram, correo, webhook) | Externo (no usa el sistema) |
| **Asistente con MCP** | Agente de IA que opera herramientas del sistema mediante el conector MCP | Cuenta de servicio |
| **Proveedor de IA** | Modelo Claude opcional para clasificar y redactar; si falla, se usa el proveedor local | Clave en el servidor |

## 2. Requerimientos funcionales

| ID | Requerimiento | Actor | Endpoint principal |
|---|---|---|---|
| RF-01 | Orientar ante síntomas o preguntas de salud con protocolos verificados, citando la fuente | Ciudadano | `POST /api/ai/dispatch` |
| RF-02 | Detectar banderas rojas (15) y derivar a emergencia antes de cualquier IA | Ciudadano | `POST /api/ai/dispatch` |
| RF-03 | Responder "Sin datos verificados" si ningún protocolo alcanza puntaje 0,75 | Ciudadano | `POST /api/ai/dispatch` |
| RF-04 | Bloquear dosis, frecuencias, indicaciones de fármacos y diagnósticos en toda respuesta | Sistema | Aduana Zod |
| RF-05 | Listar centros con filtros (especialidad, parroquia, tipo, abierto ahora) y distancia | Ciudadano | `GET /api/ambulatories` |
| RF-06 | Encontrar los centros abiertos más cercanos a una ubicación | Ciudadano | `GET /api/ambulatories/nearest` |
| RF-07 | Consultar disponibilidad de un insumo por centro (disponible, pocas unidades, agotado) | Ciudadano | `GET /api/ambulatories/supplies/availability` |
| RF-08 | Registrar un reporte comunitario anónimo de síntomas | Ciudadano | `POST /api/epidemic-alerts/reports` |
| RF-09 | Generar una alerta automática al reunir ≥ 5 reportes similares (≥ 0,82) en 500 m y 24 h | Sistema | Radar |
| RF-10 | Notificar en tiempo real alertas, cambios de inventario y jornadas | Sistema | Socket.IO |
| RF-11 | Gestionar el estado de una alerta (activa, en seguimiento, cerrada, descartada) con historial | Epidemiólogo | `PATCH /api/epidemic-alerts/:id` |
| RF-12 | Publicar guardias de un centro (máximo 72 h cada una) | Coordinador | `PUT /api/ambulatories/:id/guards` |
| RF-13 | Actualizar inventario; el servidor calcula el estado | Coordinador | `PUT /api/ambulatories/:id/stock` |
| RF-14 | Registrar una entrega de insumo con comprobante QR y descontar el inventario | Coordinador | `POST /api/deliveries/ambulatory/:id` |
| RF-15 | Verificar públicamente un comprobante QR | Ciudadano | `GET /api/deliveries/verify/:code` |
| RF-16 | Anular un comprobante con motivo y reponer el inventario | Coordinador | `PATCH /api/deliveries/:id/void` |
| RF-17 | Programar, modificar o cancelar jornadas preventivas | Epidemiólogo / Coordinador | `/api/campaigns` |
| RF-18 | Avisar automáticamente a los comités de las parroquias afectadas | Sistema | Conector de avisos |
| RF-19 | Enviar avisos manuales a comités (pasan la aduana ética) y reintentar fallidos | Epidemiólogo | `/api/notifications` |
| RF-20 | Cargar y retirar protocolos del RAG (texto o archivo) | Epidemiólogo | `/api/ai/protocols` |
| RF-21 | Gestionar usuarios y roles (baja lógica) | Administrador | `/api/users` |
| RF-22 | Gestionar comités de salud (baja lógica) | Administrador | `/api/committees` |
| RF-23 | Subir imágenes (JPG, PNG, WEBP ≤ 2 MB) | Coordinador / Admin | `/api/uploads` |
| RF-24 | Operar el sistema desde un asistente de IA con 10 herramientas MCP | Asistente MCP | `npm run mcp` |
| RF-25 | App Android: centro abierto más cercano por GPS, orientador, jornadas, radar y lector QR | Ciudadano | API REST |

## 3. Requerimientos no funcionales

| ID | Categoría | Requerimiento | Verificación |
|---|---|---|---|
| RNF-01 | Seguridad clínica | 0 respuestas con prescripción; 100 % con descargo | Pruebas de ética y banderas rojas |
| RNF-02 | Rendimiento | Orientación en < 1,5 s con el proveedor local | Postman: 19 ms (local) |
| RNF-03 | Seguridad técnica | JWT con expiración, contraseñas con bcrypt, Helmet, CORS limitado, límite de peticiones | Pruebas de permisos |
| RNF-04 | Validación | Zod en toda entrada (POST/PUT/PATCH, consultas y parámetros) y en la salida de la IA | Pruebas y colección Postman |
| RNF-05 | Errores | Formato `{ message, code }` legible con sugerencia; sin trazas internas | Pruebas de errores |
| RNF-06 | Datos | `status: Boolean` y `timestamps` en todo modelo; sin borrado físico; campos en inglés | `policies.test.js` |
| RNF-07 | Privacidad | Sin texto del ciudadano, ubicación redondeada, archivo a 7 días, comprobantes sin datos personales | Prueba de retención |
| RNF-08 | Accesibilidad | Modo oscuro de alto contraste por defecto (≥ 4,5:1), foco visible, etiquetas en formularios, responsive | Prueba de contraste |
| RNF-09 | Disponibilidad | 24/7 con PM2 + Nginx en el puerto 18504 | Despliegue (pendiente) |
| RNF-10 | IA | Timeout, máximo 2 reintentos y registro de lo enviado y su costo | Prueba de costo |
| RNF-11 | Portabilidad | Funciona sin internet ni claves (embeddings locales y proveedor local) | Pruebas en MongoDB en memoria |

## 4. Casos de uso

### CU-01 · Pedir orientación por síntomas
**Actor:** Ciudadano · **Precondición:** ninguna.
1. Escribe su consulta en el orientador (opcionalmente comparte ubicación).
2. El sistema revisa banderas rojas; si no hay, clasifica la intención.
3. Recupera protocolos con puntaje ≥ 0,75 y compone la orientación con las fuentes.
4. Recomienda centros abiertos (cercanos si hay ubicación) y muestra el descargo.

**Alternativos:** 2a. Hay bandera roja → mensaje de emergencia, hospital de referencia y botón para llamar al 911 (CU-02). 3a. Ningún protocolo alcanza 0,75 → "Sin datos verificados" y derivación al ambulatorio. 3b. La redacción del LLM incumple una regla ética → se usa la versión local extractiva.

### CU-02 · Atender una emergencia
**Actor:** Ciudadano. El sistema detecta un signo de alarma (dolor en el pecho, dificultad respiratoria, sangrado en el embarazo, signos de preeclampsia, mordedura de serpiente, entre otros) y responde de inmediato con el centro de emergencia y los números 911 y 171, sin consultar al RAG ni al LLM.

### CU-03 · Buscar un centro abierto o una guardia
**Actor:** Ciudadano. Filtra por especialidad, parroquia o tipo, o usa su ubicación; el mapa y la lista muestran si está abierto ahora, sus guardias activas y la fecha de última actualización. **Alternativo:** sin centros abiertos con esa especialidad → se ofrece la emergencia del hospital.

### CU-04 · Consultar disponibilidad de un insumo
**Actor:** Ciudadano. Busca un insumo (p. ej., suero de rehidratación); el sistema lista los centros con su estado y distancia, y advierte si requiere orden médica.

### CU-05 · Reportar síntomas en la comunidad
**Actor:** Ciudadano. Describe los síntomas, la edad aproximada y cuántas personas, y marca su sector. El sistema guarda solo conceptos, categoría y ubicación redondeada. **Alternativos:** el texto contiene una bandera roja → se responde como emergencia y no se guarda; es el 5.º reporte similar del sector → se crea una alerta (CU-06).

### CU-06 · Gestionar una alerta del radar
**Actor:** Epidemiólogo. Recibe la alerta en vivo, revisa los reportes agrupados, cambia su estado con una nota (queda en el historial) y, si corresponde, programa una jornada (CU-08). Los comités de las parroquias afectadas reciben aviso automático.

### CU-07 · Actualizar guardias e inventario de un centro
**Actor:** Coordinador. Selecciona su centro, publica guardias (hora de Venezuela) y actualiza cantidades; el estado de cada insumo lo calcula el servidor y se difunde en vivo. **Restricción:** solo su centro; guardias de máximo 72 h.

### CU-08 · Programar una jornada preventiva
**Actor:** Epidemiólogo o Coordinador. Indica tipo, lugar o centro, parroquias, fecha y público. El sistema valida que la descripción no tenga indicaciones de fármacos y avisa a los comités suscritos. Cancelar la jornada envía el aviso de suspensión.

### CU-09 · Entregar un insumo con comprobante QR
**Actor:** Coordinador. Registra insumo y cantidad; el sistema descuenta el inventario y emite un código de 12 caracteres con su QR. **Alternativos:** existencia insuficiente → error 409 legible; entrega errónea → anulación con motivo y reposición (RF-16).

### CU-10 · Verificar un comprobante
**Actor:** Ciudadano. Escanea el QR con la app o la cámara, o escribe el código; el sistema indica si es válido o anulado, qué se entregó, cuánto, dónde y cuándo, sin datos personales.

### CU-11 · Cargar un protocolo al RAG
**Actor:** Epidemiólogo. Sube el texto o un archivo .txt/.md con título, fuente y categoría; el sistema lo fragmenta, calcula los embeddings y lo deja indexado. Retirarlo es lógico y conserva la auditoría.

### CU-12 · Operar el sistema desde un asistente de IA (MCP)
**Actor:** Asistente MCP. Con una cuenta de servicio consulta alertas, jornadas y comités, programa o cancela jornadas y reintenta avisos fallidos, con los mismos permisos y validaciones de la API.

## 5. Trazabilidad con los objetivos

| Objetivo | Requerimientos | Casos de uso |
|---|---|---|
| OE1 Modelado y base vectorial | RF-05, RF-07, RF-08, RF-20, RNF-06 | CU-03, CU-04, CU-11 |
| OE2 Backend y motor multi-agente | RF-01 a RF-04, RF-09 a RF-16 | CU-01, CU-02, CU-05 a CU-10 |
| OE3 Portal web Angular | RF-01, RF-05 a RF-08, RF-11 a RF-22, RNF-08 | CU-01 a CU-11 |
| OE4 App móvil Kotlin | RF-06, RF-08, RF-15, RF-25 | CU-01, CU-03, CU-05, CU-10 |
| OE5 Conector MCP | RF-17 a RF-19, RF-24 | CU-06, CU-08, CU-12 |
