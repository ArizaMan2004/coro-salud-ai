# Estudio e investigación

**Coro Salud IA** · `prj04-coro-salud-ia` · UNEFA Núcleo Falcón · Inteligencia Artificial (ESI-31153)
Grupo Coro Salud Pública IA · Versión 1.0 · 17 de diciembre de 2026

---

## 1. Propósito del estudio

Este documento reúne la investigación que sustenta las decisiones técnicas del proyecto: el contexto del problema, las alternativas evaluadas para cada componente de inteligencia artificial, los experimentos que hicimos sobre el sistema construido (con sus resultados medidos) y las consideraciones éticas y de privacidad. Las cifras de los apartados 4 y 5 provienen de mediciones propias sobre el código del repositorio; no se presentan estadísticas sanitarias de Coro porque el proyecto aún no cuenta con datos oficiales del MPPS.

## 2. Contexto del problema

El Documento Maestro del proyecto identifica tres necesidades en la atención primaria de Coro y La Vela: saber **qué centro está abierto y con qué guardia o insumo**, evitar que **cuadros leves saturen la emergencia** del Hospital Universitario Dr. Alfredo Van Grieken, y **detectar a tiempo agrupamientos de síntomas** en la comunidad para programar fumigación o vacunación.

De ese planteamiento derivamos cuatro preguntas de investigación:

1. ¿Cómo orientar a la población con información sanitaria **confiable** sin que el sistema diagnostique ni recete?
2. ¿Cómo recuperar el protocolo pertinente para una consulta en lenguaje coloquial venezolano ("calentura", "me picó una culebra") **sin depender de internet ni de un servicio de pago**?
3. ¿Cómo detectar un posible brote a partir de reportes **anónimos** y en texto libre?
4. ¿Cómo hacer que los avisos lleguen a los **comités de salud** por los canales que ya usan?

## 3. Estado del arte y alternativas evaluadas

### 3.1 Orientación con IA generativa y recuperación aumentada (RAG)

Los modelos de lenguaje pueden "alucinar" información. La técnica de **recuperación aumentada** (Lewis et al., 2020) limita la respuesta a fragmentos de documentos recuperados, lo que permite citar la fuente y negarse cuando no hay respaldo. Evaluamos tres opciones:

| Alternativa | Ventaja | Desventaja | Decisión |
|---|---|---|---|
| Solo un LLM con instrucciones | Respuestas fluidas | No garantiza veracidad; requiere internet y costo por consulta | Descartada como única vía |
| Búsqueda por palabras clave | Simple y local | Falla con sinónimos ("calentura" ≠ "fiebre") | Insuficiente |
| RAG con embeddings locales + LLM opcional | Funciona sin internet, cita fuentes, el LLM solo redacta | Requiere calibrar el umbral | **Adoptada** |

### 3.2 Embeddings sin dependencias externas

Para que el sistema funcione en el servidor institucional sin claves ni internet, usamos **feature hashing** (Weinberger et al., 2009): el texto se convierte en un vector disperso de 512 dimensiones a partir de tres tipos de rasgos con pesos distintos: **conceptos clínicos** canónicos (peso 5, con un diccionario de expresiones venezolanas: "calentura" → fiebre, "suelto del estómago" → diarrea), **palabras** con raíz simple (peso 1) y **trigramas** de caracteres (peso 0,15, toleran errores de tipeo). El vector se normaliza y la similitud se mide con el coseno. Es determinista y reproducible; si en el futuro se adopta un modelo semántico, basta con agregar otro proveedor y reindexar.

### 3.3 Arquitectura multi-agente con aduana determinista

En lugar de un único modelo que decide todo, el orientador es una tubería de agentes con responsabilidades separadas: **RedFlagAgent** (banderas rojas, sin IA), **RouterAgent** (intención), trabajadores especializados (orientación, centros, insumos, reportes) y una **aduana Zod** que valida la salida contra 5 patrones prohibidos (dosis, frecuencia de administración, indicación de fármacos, suspensión de tratamientos y diagnóstico definitivo). Si la redacción del LLM incumple una regla, se reemplaza por la versión extractiva local. Así la seguridad no depende de que el modelo "obedezca".

### 3.4 Vigilancia sindrómica comunitaria

La detección se basa en agrupar reportes **cercanos en espacio, tiempo y contenido**. Se adoptaron los parámetros del Documento Maestro: alerta cuando hay **≥ 5 reportes** con similitud del coseno **≥ 0,82**, en un radio de **500 m** y una ventana de **24 h**. La consulta geoespacial usa índices `2dsphere` de MongoDB; la similitud usa el mismo embedding del RAG. La alerta es **preventiva** y requiere validación del equipo de epidemiología antes de comunicarse como brote.

### 3.5 Integración con herramientas: Model Context Protocol (MCP)

MCP es un protocolo abierto para que asistentes de IA usen herramientas externas de forma estructurada. Implementamos un servidor MCP (`coro-salud`) con 10 herramientas (consultar alertas, jornadas, comités, programar o cancelar jornadas, gestionar alertas, reintentar avisos). Los avisos salen por Telegram, correo o webhook; por defecto funcionan en modo simulado para no depender de credenciales.

## 4. Experimentos y resultados medidos

### 4.1 Calibración del umbral RAG (política oficial: 0,75)

La guía de la cátedra exige responder "sin datos verificados" cuando el puntaje sea menor a 0,75. Medimos el coseno de nuestro embedding sobre consultas de tres tipos:

| Tipo de consulta | Coseno observado |
|---|---|
| Pertinentes (respaldadas por un protocolo) | 0,26 – 0,47 (la mayoría entre 0,41 y 0,47) |
| De salud sin protocolo cargado | 0,06 – 0,32 |
| Ajenas a la salud | 0,00 – 0,08 |

Con el coseno puro, un umbral de 0,75 bloquearía todas las respuestas. Definimos un **puntaje híbrido**:

> **puntaje = 0,6 · cobertura + 0,4 · min(1, coseno / 0,4)**

donde *cobertura* es la fracción del peso de la consulta (conceptos, palabras y trigramas, sin palabras de relleno como "debo" o "estoy") que aparece en el fragmento del protocolo. Resultados con el umbral de 0,75:

| Tipo de consulta | Puntaje observado | Resultado |
|---|---|---|
| Respaldadas por protocolo | 0,75 – 1,00 | Responde con fuentes |
| De salud sin protocolo | 0,36 – 0,71 | "Sin datos verificados" |
| Ajenas a la salud | 0,04 – 0,22 | "Sin datos verificados" o fuera de alcance |

Un caso pertinente queda por debajo del umbral: "qué hago si me pica un zancudo" (el protocolo de dengue no usa esa expresión). Se registra como mejora pendiente del diccionario de conceptos.

### 4.2 Cobertura de vacunación y control prenatal

En una primera prueba, de 13 preguntas frecuentes sobre vacunación y embarazo solo **1** recibía orientación: el enrutador enviaba "¿cuándo vacuno a mi bebé?" al buscador de insumos y "¿cada cuánto voy a control?" al localizador de centros. Tras agregar cinco protocolos y una regla de enrutamiento para preguntas informativas, las **11 preguntas informativas** reciben orientación con su fuente y las 2 preguntas de ubicación ("¿dónde…?") siguen yendo al localizador. Durante esta prueba detectamos que la frase "estoy embarazada, se me hinchó la cara y me duele la cabeza" (signos de preeclampsia) no se derivaba a emergencia; se agregó como bandera roja.

### 4.3 Radar con reportes idénticos

Al simular cinco vecinos que envían exactamente el mismo texto, la similitud resultó 1,0000000000000002 por redondeo de punto flotante y la creación de la alerta fallaba. Se acotó la similitud a [-1, 1] y se agregó una prueba de regresión.

### 4.4 Tiempo de respuesta

Métrica del Documento Maestro: responder en menos de 1,5 s. En la ejecución de la colección Postman contra el servidor local (54 peticiones):

| Petición | Tiempo |
|---|---|
| Orientación con protocolo (RAG) | 19 ms |
| Respuesta "Sin datos verificados" | 17 ms |
| Bandera roja → emergencia | 7 ms |
| Centros abiertos más cercanos | 7 ms |
| Mediana de las 54 peticiones / máximo | 7 ms / 72 ms |

Las cifras corresponden al proveedor local; con Claude activado se agrega la latencia de la red y del modelo, acotada por un *timeout* configurable y como máximo 2 reintentos.

### 4.5 Accesibilidad: contraste del modo oscuro

Relación de contraste medida sobre la paleta oficial (mínimo AA: 4,5:1):

| Texto / fondo | Relación |
|---|---|
| Texto principal sobre fondo (#e8eef5 / #0b0f14) | 16,5 : 1 |
| Texto principal sobre tarjeta (#e8eef5 / #161d26) | 14,5 : 1 |
| Texto secundario sobre tarjeta (#9fb0c3 / #161d26) | 7,7 : 1 |
| Texto sobre botón primario (#0b0f14 / #2f81f7) | 5,1 : 1 |
| Texto sobre franja de emergencia (#0b0f14 / #f85149) | 5,7 : 1 |
| Enlaces sobre tarjeta (#58a6ff / #161d26) | 6,7 : 1 |

El blanco sobre el azul primario (#2f81f7) da 3,9:1 y no cumple; por eso el texto sobre botones es oscuro. Estas relaciones se verifican con pruebas automáticas en ambos temas.

## 5. Consideraciones éticas y de privacidad

- **No sustituye al profesional.** Toda respuesta incluye descargo y deriva a un centro.
- **Minimización de datos.** No se guarda el texto del ciudadano; la ubicación se redondea a ~100 m; a los 7 días los reportes se archivan y se les quitan los detalles; las entregas de insumos no registran a la persona; la bitácora del orientador solo guarda metadatos (intención, agentes, latencia, costo).
- **Transparencia.** Cada orientación cita su protocolo y marca los contenidos de demostración.
- **Alertas responsables.** El radar emite alertas *preventivas* que requieren validación humana.
- **Claves y costos.** La clave del proveedor de IA vive solo en el servidor; cada llamada registra tokens y costo.

## 6. Conclusiones

1. Un RAG con embeddings locales y un puntaje híbrido calibrado permite cumplir el umbral oficial de 0,75 sin depender de internet, respondiendo con fuente cuando hay respaldo y negándose cuando no.
2. La seguridad clínica debe ser **determinista** (banderas rojas y aduana) y no delegarse al modelo generativo.
3. Las pruebas con preguntas reales revelaron fallas que no se veían en la revisión del código (enrutamiento, preeclampsia, similitud > 1); conviene ampliar el banco de preguntas con el personal de salud.
4. El paso siguiente es reemplazar los protocolos y el directorio de demostración por los oficiales del MPPS y validar los umbrales con datos reales.

## 7. Referencias

- Documento Maestro Teórico y Manual Maestro de Prompts — Coro Salud Pública IA (material de la cátedra, 2026).
- Lewis, P. et al. (2020). *Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks.* NeurIPS 2020.
- Weinberger, K. et al. (2009). *Feature Hashing for Large Scale Multitask Learning.* ICML 2009.
- Organización Mundial de la Salud (2016). *Recomendaciones de la OMS sobre atención prenatal para una experiencia positiva del embarazo.*
- Organización Panamericana de la Salud. *Inmunización* y *Salud materna* (paho.org).
- W3C (2018). *Web Content Accessibility Guidelines (WCAG) 2.1.*
- Model Context Protocol. Especificación (modelcontextprotocol.io).
