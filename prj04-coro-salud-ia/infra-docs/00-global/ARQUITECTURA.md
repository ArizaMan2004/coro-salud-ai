# ARQUITECTURA — Coro Salud IA (`prj04-coro-salud-ia`)

> **Fase 0 (PLAN) — Prompt 0.1.** Fuente de verdad del dominio para cualquier agente de IA o
> integrante del equipo. Antes de escribir código, leer este archivo junto con
> `REGLAS-NEGOCIO.md`, `contratos-dominios/API-CONTRATOS.md`, `MODELO-DATOS.md` y la skill correspondiente en `.opencode/skills/` (ver `AGENTS.md`).
>
> Proyecto 04 de `suite-unefa-2027` · Cátedra: Inteligencia Artificial (ESI-31153), UNEFA Núcleo Falcón
> Base de datos: `db_prj04_coro_salud` · Puerto: `18504` · Dominio: `https://coro-salud-ia.atd-latam.com`
>
> Convención de datos: todo modelo tiene `status: Boolean` (borrado lógico) y `timestamps`; los estados de negocio
> se llaman `<entidad>State`. Resumen por colección en `MODELO-DATOS.md`.

---

## 1. DESCRIPCIÓN GENERAL

Coro Salud Pública IA es una plataforma cívico-sanitaria de **orientación preventiva**,
**disponibilidad en tiempo real de guardias e insumos** en la red ambulatoria urbana y
**vigilancia epidemiológica comunitaria** para el Municipio Miranda (Coro) y el eje Coro–La Vela
(Municipio Colina).

Integra:

- Un **Orientador Sanitario** conversacional basado en **RAG** (búsqueda vectorial por similitud del
  coseno sobre protocolos de atención primaria del MPPS).
- Un **Motor de Despacho Multi-Agente** (`Router → Workers`) con **aduana determinista Zod** en la
  entrada y en la salida de cada agente.
- Un **Radar Epidemiológico** que agrupa reportes comunitarios anónimos por similitud semántica y
  cercanía geográfica, y emite alertas por **Socket.IO**.
- Un **conector MCP** que notifica jornadas de vacunación, control prenatal y alertas por parroquia.

El sistema **orienta y deriva**; **nunca diagnostica ni receta** (ver §6).

---

## 2. PROBLEMA Y OBJETIVOS

### 2.1 Problemas que resuelve

| # | Problema | Cómo lo resuelve el sistema |
|---|----------|-----------------------------|
| P1 | Los ciudadanos recorren varios ambulatorios buscando guardia pediátrica, nebulización, suero antiofídico, toxoide tetánico o medicamentos crónicos sin información actualizada. | Directorio georreferenciado con guardias activas e inventario de insumos actualizado por cada centro. |
| P2 | La emergencia del Hospital Universitario Dr. Alfredo Van Grieken se congestiona con cuadros leves de atención primaria. | Orientación preventiva que deriva al ambulatorio parroquial adecuado y reserva el hospital para banderas rojas. |
| P3 | Los brotes (febriles, gastrointestinales) se detectan tarde. | Agrupación vectorial + geográfica de reportes comunitarios con alerta temprana automática. |

### 2.2 Objetivos específicos (resumen del Documento Maestro)

- **OE1** Modelado NoSQL: centros GeoJSON, guardias, insumos, protocolos vectorizados, reportes anónimos.
- **OE2** API Node.js 26 ESM + Express 5 con Zod, búsqueda por coseno y alertas Socket.IO.
- **OE3** SPA Angular 22 (Standalone + Signals): orientador, mapa, buscador de insumos, radar.
- **OE4** App Android Kotlin MVVM: ambulatorio abierto más cercano por GPS, jornadas, lector QR.
- **OE5** Conector MCP de jornadas preventivas y alertas por parroquia.

---

## 3. ÁMBITO, ACTORES Y ROLES

### 3.1 Ámbito geográfico

- **Municipio Miranda (Coro):** parroquias Santa Ana, San Antonio, San Gabriel y Guzmán Guillermo.
- **Municipio Colina:** La Vela de Coro (eje Coro–La Vela).
- **Caja de validación geográfica** (rechazar coordenadas fuera de ella con Zod):
  latitud `11.35 … 11.50`, longitud `-69.75 … -69.52`.

> Los nombres exactos de parroquias y el directorio de centros deben ser confirmados por el
> rol *QA & Sanitary Data Curator* antes de cargarse como datos reales en `backend/seed/`.

### 3.2 Actores y roles (RBAC)

| Rol (`role`) | Quién es | Puede |
|--------------|----------|-------|
| `ciudadano` (anónimo, sin login) | Habitante de Coro / La Vela | Usar el orientador, ver mapa, buscar insumos, enviar reportes comunitarios anónimos. |
| `coordinador_ambulatorio` | Personal de un centro | Actualizar guardias, inventario y horarios **solo de su centro** (`centerId`). |
| `epidemiologo` | Coordinación epidemiológica municipal | Ver radar completo, gestionar alertas, programar jornadas. |
| `admin` | Equipo técnico | Gestionar usuarios, centros, catálogo de insumos y carga de protocolos PDF. |

---

## 4. MODELOS DE DATOS (MongoDB / Mongoose)

Convenciones generales:

- Todas las colecciones con `timestamps: true` (`createdAt`, `updatedAt`).
- Coordenadas siempre en **GeoJSON `Point`** con orden **`[longitud, latitud]`** e índice `2dsphere`.
- Enums en MAYÚSCULAS_CON_GUION_BAJO; nombres de campos en `camelCase`.
- Cada esquema Mongoose tiene un **esquema Zod espejo** en el módulo correspondiente
  (`/api/<modulo>/<modulo>.schema.js`) que valida toda entrada antes de tocar la base de datos.

### 4.1 `Ambulatory` — Centros asistenciales de la red urbana

Colección: `ambulatories`

| Campo | Tipo | Reglas |
|-------|------|--------|
| `code` | String | Único, p. ej. `AMB-SANTAANA-01`. |
| `name` | String | Requerido. |
| `type` | Enum | `AMBULATORIO_TIPO_I`, `AMBULATORIO_TIPO_II`, `AMBULATORIO_TIPO_III`, `CDI`, `HOSPITAL`. |
| `municipality` | Enum | `MIRANDA`, `COLINA`. |
| `parish` | String | Una de las parroquias del §3.1. |
| `address` | String | Dirección de referencia legible. |
| `location` | GeoJSON Point | `{ type: 'Point', coordinates: [lng, lat] }`, índice `2dsphere`, dentro de la caja §3.1. |
| `phone` | String | Opcional. |
| `services` | [String] | Servicios regulares: `PEDIATRIA`, `MEDICINA_GENERAL`, `NEBULIZACION`, `VACUNACION`, `CONTROL_PRENATAL`, `ODONTOLOGIA`, `LABORATORIO`, `EMERGENCIA`, etc. |
| `openingHours` | [{ `day` 0-6, `open` "HH:mm", `close` "HH:mm" }] | `24h` se representa como `open: "00:00", close: "23:59"`. |
| `guards` | [Guard] | Subdocumentos, ver abajo. |
| `status` | Boolean | Borrado lógico: `false` = centro cerrado o dado de baja (no se muestra). |
| `lastReportedAt` | Date | Última actualización hecha por el coordinador. Si pasa de **24 h**, la UI marca el dato como *posiblemente desactualizado*. |
| `updatedBy` | ObjectId → `User` | Auditoría. |

**Subdocumento `Guard` (guardia activa):**

| Campo | Tipo | Reglas |
|-------|------|--------|
| `specialty` | Enum | `PEDIATRIA`, `MEDICINA_GENERAL`, `GINECO_OBSTETRICIA`, `TRAUMATOLOGIA`, `EMERGENCIA`, … |
| `startsAt` / `endsAt` | Date | `endsAt > startsAt`. |
| `guardState` | Enum | `ACTIVA`, `PROGRAMADA`, `SUSPENDIDA`. |
| `notes` | String | Opcional. **No** se guardan datos personales del médico de guardia. |

Una guardia se considera **abierta ahora** si `guardState = ACTIVA` y `startsAt ≤ ahora < endsAt`.

Consultas típicas:

- Centro abierto más cercano: `$geoNear` sobre `location` filtrando `status: true` y guardia abierta.
- Filtros del mapa: especialidad de guardia, parroquia, tipo de centro, distancia máxima (m).

### 4.2 `Supply` — Catálogo de insumos esenciales

Colección: `supplies`

| Campo | Tipo | Reglas |
|-------|------|--------|
| `code` | String | Único, p. ej. `VAC-TOXOIDE-TETANICO`. |
| `name` | String | Nombre genérico (sin marcas comerciales). |
| `category` | Enum | `VACUNA`, `SUERO`, `ANTIOFIDICO`, `MEDICAMENTO_ESENCIAL`, `MEDICAMENTO_CRONICO`, `INSUMO_NEBULIZACION`, `MATERIAL_CURACION`. |
| `presentation` | String | Ej. "ampolla", "frasco", "caja". |
| `requiresPrescription` | Boolean | Si es `true`, la IA **solo informa disponibilidad** y recuerda que requiere orden médica. |
| `status` | Boolean | Borrado lógico. |

### 4.3 `SupplyStock` — Inventario por centro

Colección: `supply_stocks` · Índice único compuesto `{ ambulatoryId, supplyId }`.

| Campo | Tipo | Reglas |
|-------|------|--------|
| `ambulatoryId` | ObjectId → `Ambulatory` | Requerido. |
| `supplyId` | ObjectId → `Supply` | Requerido. |
| `quantity` | Number | Entero ≥ 0. |
| `lowStockThreshold` | Number | Entero ≥ 0. |
| `stockState` | Enum (derivado) | `DISPONIBLE` (`quantity > lowStockThreshold`), `BAJO` (`0 < quantity ≤ lowStockThreshold`), `AGOTADO` (`quantity = 0`). Se calcula en un hook `pre('save')`, nunca lo envía el cliente. |
| `expiresAt` | Date | Opcional; lotes vencidos no cuentan como disponibles. |
| `reportedAt` | Date | Momento de la última actualización del coordinador. |
| `reportedBy` | ObjectId → `User` | Auditoría. |

Cada cambio de stock emite el evento Socket.IO `supply:updated` (ver `api_contracts.md`).

### 4.4 `ProtocolDocument` y `ProtocolChunk` — Base vectorial RAG

Los protocolos de atención primaria del **MPPS** (PDF) se cargan desde la consola de administración
(Pantalla 5), se dividen en fragmentos y se vectorizan.

**`ProtocolDocument`** (colección `protocol_documents`):

| Campo | Tipo | Reglas |
|-------|------|--------|
| `title` | String | Requerido. |
| `source` | String | Institución emisora (p. ej. "MPPS"). Obligatorio: **no se indexan documentos sin fuente oficial**. |
| `category` | Enum | `TRIAJE`, `PEDIATRIA`, `ENFERMEDADES_VECTORIALES` (dengue, chikungunya, zika), `GASTROINTESTINAL`, `RESPIRATORIO`, `MATERNO_INFANTIL`, `VACUNACION`, `ACCIDENTES_OFIDICOS`, `CRONICOS`. |
| `version` / `publishedAt` | String / Date | Trazabilidad. |
| `filePath` | String | Ruta en `/uploads/documents/`. |
| `documentState` | Enum | `PROCESANDO`, `INDEXADO`, `ERROR`, `RETIRADO`. Retirar = `documentState=RETIRADO` y `status=false`. |
| `uploadedBy` | ObjectId → `User` | Solo `admin` o `epidemiologo`. |

**`ProtocolChunk`** (colección `protocol_chunks`):

| Campo | Tipo | Reglas |
|-------|------|--------|
| `documentId` | ObjectId → `ProtocolDocument` | Índice. |
| `chunkIndex` | Number | Orden dentro del documento. |
| `text` | String | ~500–800 tokens, solapamiento ~100 tokens. |
| `embedding` | [Number] | Longitud = `EMBEDDING_DIM` (variable de entorno, fija para toda la colección). |
| `embeddingModel` | String | Modelo usado; si cambia el modelo, se re-indexa todo. |
| `category` | Enum | Heredada del documento (permite pre-filtrar). |
| `containsRedFlags` | Boolean | Marca fragmentos que describen signos de alarma. |

**Recuperación (RAG):**

1. Se vectoriza la consulta del ciudadano con el mismo `embeddingModel`.
2. Se calcula la **similitud del coseno** contra los fragmentos (pre-filtrados por `category` si el
   Router la detecta). Implementación inicial en Node sobre los vectores en MongoDB; migrable a
   `$vectorSearch` si se usa MongoDB Atlas.
3. Se toman los **top-k = 5** fragmentos con puntaje **≥ `RAG_MIN_SCORE` = 0,75** (umbral oficial de la cátedra).
   Puntaje híbrido: `0,6 · cobertura + 0,4 · min(1, coseno / 0,4)`, donde *cobertura* es la fracción del peso de la
   consulta (conceptos clínicos, palabras, trigramas) presente en el fragmento. Si ninguno alcanza 0,75,
   el agente **no inventa**: responde "Sin datos verificados" y deriva al ambulatorio (sin llamar al LLM).
4. La respuesta cita la fuente (`title`, `source`, `version`) de cada fragmento usado.

### 4.5 `CommunityReport` — Reporte comunitario anónimo de síntomas

Colección: `community_reports`

| Campo | Tipo | Reglas |
|-------|------|--------|
| `symptomCategory` | Enum | `FEBRIL`, `GASTROINTESTINAL`, `RESPIRATORIO`, `ERUPTIVO`, `OTRO` (asignada por el agente). |
| `concepts` | [String] | Conceptos clínicos extraídos del texto (p. ej. `fiebre`, `cefalea`). **El texto del ciudadano no se guarda.** |
| `embedding` | [Number] | Vector del texto, mismo modelo que §4.4. |
| `location` | GeoJSON Point | Precisión **reducida a ~3 decimales (~100 m)** para proteger la privacidad. |
| `parish` | String | Calculada a partir de la ubicación. |
| `ageRange` | Enum | `0-4`, `5-14`, `15-29`, `30-59`, `60+`, `NO_INDICA`. Opcional. |
| `affectedCount` | Number | Personas afectadas en el hogar (1–20). |
| `clusterId` | ObjectId → `EpidemicAlert` | Asignado si el reporte entra en un brote. |
| `source` | Enum | `WEB`, `MOVIL`, `ORIENTADOR`. |
| `createdAt` | Date | A los **7 días** `cronjobs/retention.cron.js` lo archiva (`status=false`) y le quita vector y conceptos (sin borrado físico). |

Nunca se guarda IP, identificador de dispositivo ni datos personales del ciudadano.

### 4.6 `EpidemicAlert` — Alerta temprana de brote

Colección: `epidemic_alerts`

| Campo | Tipo | Reglas |
|-------|------|--------|
| `symptomCategory` | Enum | Igual que §4.5. |
| `centroid` | GeoJSON Point | Centro geográfico del agrupamiento. |
| `radiusMeters` | Number | `500` por defecto. |
| `reportIds` | [ObjectId] | Reportes del agrupamiento. |
| `reportCount` | Number | ≥ 5 para crear la alerta. |
| `avgSimilarity` | Number | Similitud media del grupo (≥ 0.82). |
| `parish` | String | |
| `severity` | Enum | `PREVENTIVA` (5–9 reportes), `ALTA` (≥ 10 reportes o ≥ 1 bandera roja en el grupo). |
| `alertState` | Enum | `ACTIVA`, `EN_SEGUIMIENTO`, `CERRADA`, `DESCARTADA`. |
| `handledBy` | ObjectId → `User` | `epidemiologo` que la gestiona. |
| `windowStart` / `windowEnd` | Date | Ventana de 24 h evaluada. |

### 4.7 `HealthCampaign` — Jornadas preventivas (para el conector MCP)

Colección: `health_campaigns`

| Campo | Tipo | Reglas |
|-------|------|--------|
| `type` | Enum | `VACUNACION`, `CONTROL_PRENATAL`, `FUMIGACION`, `DESPARASITACION`, `OTRA`. |
| `title` / `description` | String | |
| `ambulatoryId` | ObjectId → `Ambulatory` | Opcional (puede ser jornada en comunidad). |
| `parishes` | [String] | Parroquias destino. |
| `location` | GeoJSON Point | Opcional. |
| `startsAt` / `endsAt` | Date | |
| `relatedAlertId` | ObjectId → `EpidemicAlert` | Si la jornada responde a un brote. |
| `notifiedAt` | Date | Cuándo el conector avisó a los comités. |
| `targetGroup` | String | A quién va dirigida (opcional). |
| `campaignState` | Enum | `PROGRAMADA`, `EN_CURSO`, `FINALIZADA`, `CANCELADA`. |

### 4.8 `User` — Personal autorizado

Colección: `users` (los ciudadanos **no** tienen cuenta).

| Campo | Tipo | Reglas |
|-------|------|--------|
| `fullName` / `email` | String | `email` único. |
| `passwordHash` | String | `bcrypt`, nunca se devuelve en respuestas. |
| `role` | Enum | `coordinador_ambulatorio`, `epidemiologo`, `admin`. |
| `ambulatoryId` | ObjectId → `Ambulatory` | Obligatorio si `role = coordinador_ambulatorio`. |
| `status` | Boolean | Borrado lógico. |

### 4.9 `DispatchLog` — Auditoría del motor multi-agente

Colección: `dispatchLogs` (archivo lógico a los 90 días). Guarda: `intent` detectado, agentes invocados,
banderas rojas disparadas, IDs de fragmentos RAG usados, latencia (ms), tokens y costo en US$ de las llamadas
al LLM y si la salida fue **bloqueada por Zod**. **No** guarda el texto del ciudadano ni la respuesta.

---

## 5. MOTOR MULTI-AGENTE (`POST /api/ai/dispatch`)

```text
Mensaje ciudadano
   │
   ▼
[Zod de ENTRADA] ── inválido ──► 400 con mensaje legible
   │
   ▼
[RedFlagAgent]  ── bandera roja ──► Respuesta de EMERGENCIA (fin del flujo)
   │ (siempre se ejecuta primero)
   ▼
[RouterAgent] clasifica intención
   ├── ORIENTACION_SINTOMAS   → [TriageOrientationAgent]  (RAG sobre protocolos)
   ├── BUSCAR_CENTRO          → [AmbulatoryLocatorAgent]  ($geoNear + guardias abiertas)
   ├── BUSCAR_INSUMO          → [SupplyAgent]             (SupplyStock por distancia)
   ├── REPORTAR_SINTOMAS      → [EpidemicReportAgent]     (crea CommunityReport + radar)
   └── FUERA_DE_ALCANCE       → respuesta fija y cortés
   │
   ▼
[Zod de SALIDA] ── viola reglas éticas ──► respuesta segura de respaldo + log
   │
   ▼
Respuesta al ciudadano (con descargo ético y derivación)
```

| Agente | Responsabilidad | Nunca hace |
|--------|-----------------|------------|
| `RedFlagAgent` | Detecta signos de alarma (§6.2) por reglas deterministas (palabras clave normalizadas) **y** por similitud con fragmentos `containsRedFlags`. | Esperar al LLM si una regla determinista ya disparó. |
| `RouterAgent` | Clasifica la intención y extrae entidades (síntoma, insumo, especialidad, ubicación). | Responder al ciudadano directamente. |
| `TriageOrientationAgent` | Orienta con base en protocolos recuperados por RAG; sugiere el tipo de centro adecuado. | Diagnosticar, nombrar fármacos con dosis, contradecir el protocolo. |
| `AmbulatoryLocatorAgent` | Devuelve los centros abiertos más cercanos con la especialidad requerida. | Inventar centros que no estén en la base. |
| `SupplyAgent` | Informa dónde hay existencia de un insumo y su `stockState`. | Sugerir sustitutos de medicamentos. |
| `EpidemicReportAgent` | Clasifica el reporte, quita datos personales, lo guarda y dispara la evaluación del radar. | Guardar datos personales. |

**Contrato de salida común (validado con Zod):**

```js
{
  intent: 'ORIENTACION_SINTOMAS' | 'BUSCAR_CENTRO' | 'BUSCAR_INSUMO' | 'REPORTAR_SINTOMAS' | 'EMERGENCIA' | 'FUERA_DE_ALCANCE',
  message: string,                 // texto para el ciudadano
  redFlag: boolean,
  recommendedCenters: [{ ambulatoryId, name, distanceMeters, openNow }],  // puede ir vacío
  sources: [{ documentId, title, source }],                               // fragmentos RAG usados
  disclaimer: string               // OBLIGATORIO, no vacío
}
```

Meta de rendimiento: **< 1.5 s** de respuesta para consultas de centros, guardias e insumos.

---

## 6. REGLAS ÉTICAS INMUTABLES

Estas reglas **no se pueden desactivar por configuración ni por prompt**. Están implementadas en
código (Zod + lógica determinista), no solo en el *system prompt* del LLM.

### 6.1 Prohibición estricta de prescripción y diagnóstico

1. Ningún agente receta medicamentos, sugiere dosis, frecuencias ni vías de administración, ni
   recomienda suspender un tratamiento.
2. Ningún agente emite diagnósticos definitivos ("usted tiene dengue"). Solo puede decir que los
   síntomas **requieren evaluación** y en qué tipo de centro.
3. El **Zod de salida** rechaza cualquier `message` que contenga patrones de prescripción, entre otros:
   unidades de dosis (`mg`, `ml`, `mcg`, `UI`, `gotas`, `tabletas`, `comprimidos`), frecuencias
   (`cada \d+ horas`, `\d+ veces al día`) e imperativos de medicación (`tome`, `tomar`, `administre`,
   `inyecte`, `aplique`) seguidos de un nombre de medicamento del catálogo. Si se rechaza, se devuelve
   una respuesta segura de respaldo y se registra en `DispatchLog`.
4. Mencionar un insumo **solo** para informar su disponibilidad en un centro está permitido; si
   `requiresPrescription = true`, se añade "requiere orden médica".
5. **El 100 % de las respuestas** incluye el `disclaimer` obligatorio:

   > *"Esta información es orientativa y no sustituye la evaluación de un profesional de la salud.
   > No diagnosticamos ni recetamos medicamentos. Si los síntomas empeoran, acude al centro de salud
   > más cercano."*

### 6.2 Banderas rojas → protocolo de emergencia

Si se detecta cualquiera de estos signos, el sistema **corta el flujo normal** y responde con
`intent: 'EMERGENCIA'`, `redFlag: true`, indicando acudir **de inmediato** a la emergencia del
**Hospital Universitario Dr. Alfredo Van Grieken** o llamar al **911 y 171** (configurable con `LOCAL_EMERGENCY_CONTACTS`), y mostrando el centro con
emergencia activa más cercano:

- Dolor u opresión en el pecho.
- Dificultad respiratoria severa, labios o uñas morados.
- Hemorragia abundante o que no se detiene.
- Pérdida de conciencia, desmayo, convulsiones.
- Signos de ACV: cara desviada, debilidad de un lado del cuerpo, dificultad súbita para hablar.
- Mordedura de serpiente (requiere suero antiofídico en centro hospitalario).
- Fiebre en bebés menores de 3 meses, o bebé que no come / muy decaído.
- Signos de alarma de dengue: dolor abdominal intenso, vómitos persistentes, sangrado de encías o
  nariz, somnolencia o irritabilidad.
- Deshidratación severa: no orina, ojos hundidos, mucosas muy secas, sobre todo en niños y adultos mayores.
- Embarazo con sangrado, dolor intenso o pérdida de líquido.
- Ideación suicida o autolesión.

Además: rigidez de cuello o fiebre con manchas, quemadura/trauma/golpe grave en la cabeza, y no poder beber ni retener líquidos.

La lista vive en un archivo de configuración versionado (`backend/api/ai/config/red-flags.js`) y solo puede
ampliarse, nunca reducirse sin aprobación del rol QA.

### 6.3 Privacidad y datos

- Los ciudadanos son **anónimos**: sin cuenta, sin IP, sin identificadores de dispositivo.
- Los reportes comunitarios **no guardan el texto**: solo conceptos clínicos, vector, categoría y ubicación redondeada (~100 m).
- Un reporte con bandera roja no se guarda como señal comunitaria: se responde con el protocolo de emergencia.
- Los reportes individuales se archivan a los **7 días** (`status=false`, sin vector ni conceptos); las alertas agregadas se conservan.

### 6.4 Veracidad y trazabilidad

- El orientador solo responde con información de protocolos indexados con fuente oficial (§4.4).
- Si ningún fragmento alcanza el puntaje `RAG_MIN_SCORE` (0,75), la respuesta es "Sin datos verificados" y no se llama al LLM.
- Los datos de guardias e insumos muestran la fecha de su última actualización.

---

## 7. RADAR EPIDEMIOLÓGICO

Regla oficial del proyecto:

> Si se registran **≥ 5 reportes** comunitarios con **similitud semántica ≥ 0.82** entre sí, dentro de
> un **radio de 500 metros**, en una ventana de **24 horas**, se crea una `EpidemicAlert` y se emite por
> Socket.IO el evento `epidemic:alert`.

Algoritmo (se ejecuta en cada nuevo `CommunityReport`):

1. Buscar reportes de las últimas 24 h a ≤ 500 m del nuevo reporte (`$geoNear` / `$nearSphere`),
   misma `symptomCategory` como pre-filtro opcional.
2. Calcular la similitud del coseno entre el nuevo reporte y cada vecino; quedarse con los ≥ 0.82.
3. Si el grupo (nuevo + vecinos similares) tiene ≥ 5 reportes:
   - si ya existe una alerta `ACTIVA` cercana de la misma categoría → se añaden los reportes y se
     recalcula `reportCount`, `severity` y `centroid` (evento `epidemic:alert:updated`);
   - si no → se crea la alerta (evento `epidemic:alert`).
4. El conector MCP notifica a los comités de salud de la parroquia afectada.

Las alertas son **preventivas**: las valida un `epidemiologo` antes de comunicarse como brote confirmado.

---

## 8. VISTAS DEL SISTEMA

| # | Vista (componente Angular) | Usuario | Función |
|---|----------------------------|---------|---------|
| 1 | `HealthGuideChatView` | Ciudadano | Orientador sanitario RAG con detección de banderas rojas. |
| 2 | `AmbulatoryMapView` | Ciudadano | Mapa de centros en Miranda y Colina; filtros por guardia, tipo y distancia. |
| 3 | `SupplyAvailabilityView` | Ciudadano | Buscador en vivo de vacunas, sueros, nebulizaciones y medicamentos esenciales. |
| 4 | `EpidemicRadarView` | Epidemiólogo (resumen público por parroquia) | Alertas en tiempo real por Socket.IO y coordinación de jornadas. |
| 5 | `CenterAdminView` | Coordinador / Admin | Actualizar guardias, stock e indexar protocolos PDF. |

App móvil Kotlin: ambulatorio abierto más cercano por GPS, jornadas de vacunación, reporte de síntomas
anónimo y lector QR de comprobantes de entrega de insumos.

---

## 9. REQUISITOS NO FUNCIONALES

| Aspecto | Requisito |
|---------|-----------|
| Rendimiento | Consultas de centros / guardias / insumos < 1.5 s. |
| Seguridad clínica | 0 respuestas con prescripción; 100 % con descargo (verificado por pruebas automatizadas). |
| Seguridad técnica | JWT + bcrypt para personal; `helmet`, `cors`, `express-rate-limit` (más estricto en `/api/ai/dispatch` y en reportes comunitarios). |
| Disponibilidad | 24/7 con PM2 + Nginx + SSL en Ubuntu Server, puerto `18504`. |
| Errores | Mensajes legibles con sugerencia para el usuario (Toast en Angular, Snackbar en Android). |
| Datos | Respaldo (`mongodump`) antes de cada despliegue (`AGENTS.md` §5). |

---

## 10. IDENTIDAD VISUAL

| Rol | Nombre | Hex | Uso |
|-----|--------|-----|-----|
| Dominante | Verde Esmeralda Salud | `#065F46` | Barra superior, encabezados de centros, botones primarios. |
| Secundario | Turquesa Atención Primaria | `#0D9488` | Ambulatorios con guardia abierta, rutas GPS, enlaces. |
| Interacción | Rojo Urgencia Médica | `#DC2626` | Banderas rojas, derivación a hospital, brotes activos. |
| Confirmación | Azul Insumo Disponible | `#0284C7` | Existencia de vacunas e insumos, jornadas programadas. |
| Fondo | Blanco Clínico Limpio | `#F8FAFC` | Fondo general. |

Tipografía: **Inter** (alternativa Roboto). H1 19 pt bold · H2 13 pt semibold · cuerpo 11 pt / 1.5.

---

## 11. STACK TÉCNICO

| Capa | Tecnología |
|------|-----------|
| Backend | Node.js 26 ESM, Express 5, Zod, Mongoose, Socket.IO, express-fileupload |
| IA | Proveedor de LLM y de embeddings configurable por `.env` (`AI_PROVIDER`, `AI_MODEL`, `AI_TIMEOUT_MS`, `AI_MAX_RETRIES`, `EMBEDDING_PROVIDER`, `EMBEDDING_DIM`) |
| Base de datos | MongoDB (`db_prj04_coro_salud`) con índices `2dsphere` |
| Frontend | Angular 22+ Standalone, Signals, control flow `@if/@for`, Bootstrap 5.3 |
| Móvil | Kotlin, MVVM, Retrofit + Corrutinas, GPS, lector QR |
| Integraciones | Conector MCP (avisos de jornadas y alertas) |
| DevOps | PM2, Nginx, Ubuntu Server, puerto `18504` → `coro-salud-ia.atd-latam.com` |

---

## 12. DECISIONES PENDIENTES (a resolver por el equipo)

1. **Embeddings semánticos**: hoy se usan embeddings locales deterministas (sin internet). Si se adopta un modelo semántico, re-indexar y recalibrar umbrales. El LLM es opcional (`LLM_PROVIDER=anthropic`).
2. **Directorio real de centros** de Coro y La Vela (nombres, coordenadas verificadas, servicios).
3. **Protocolos MPPS** concretos a indexar en la primera carga.
4. ~~Canal del conector MCP~~ → **Resuelto (2026-12-16):** Telegram, correo y webhook firmado por comité, con modo simulado por defecto. WhatsApp queda pendiente (requiere cuenta empresarial).
5. **Contenido del QR** de entrega de insumos (qué datos lleva y cómo se firma).

---

## 13. GLOSARIO

- **RAG:** recuperar fragmentos de documentos relevantes y darlos como contexto al LLM para que responda con base en ellos.
- **Similitud del coseno:** medida (0 a 1 en la práctica) de cuán parecidos son dos vectores de embeddings.
- **Aduana Zod:** validación estricta de datos con esquemas Zod en la entrada y la salida de cada módulo/agente.
- **Bandera roja:** signo de alarma que exige atención de emergencia inmediata.
- **Guardia:** turno de atención activo en una especialidad dentro de un centro.
- **MCP (Model Context Protocol):** protocolo para conectar agentes de IA con herramientas y servicios externos.
- **MPPS:** Ministerio del Poder Popular para la Salud (Venezuela).
