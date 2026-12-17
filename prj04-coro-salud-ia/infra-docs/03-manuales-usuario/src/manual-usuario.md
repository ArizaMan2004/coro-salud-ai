# Manual de usuario

**Coro Salud IA** · Orientación preventiva, red ambulatoria y radar epidemiológico de Coro y La Vela
UNEFA Núcleo Falcón · Inteligencia Artificial (ESI-31153) · Grupo Coro Salud Pública IA
Versión 1.0 · 17 de diciembre de 2026

---

> **Importante.** Coro Salud IA da **orientación preventiva**: no diagnostica, no receta medicamentos ni indica dosis y no reemplaza la consulta. **Ante una emergencia llama al 911 o al 171** o acude al Hospital Universitario Dr. Alfredo Van Grieken.

## Contenido

1. Antes de empezar
2. Orientador sanitario
3. Mapa y guardias
4. Insumos y vacunas
5. Radar epidemiológico
6. Verificar un comprobante de entrega
7. Aplicación Android
8. Consola de centros (personal de salud)
9. Privacidad y uso responsable
10. Preguntas frecuentes y solución de problemas
11. Glosario

## 1. Antes de empezar

**Dirección:** `https://coro-salud-ia.atd-latam.com` (en pruebas locales, `http://localhost:18504`). Funciona en cualquier navegador actual, en computadora, tableta o teléfono. La ciudadanía **no necesita crear una cuenta**.

**Elementos que siempre están en pantalla:**

- **Franja roja superior:** números de emergencia (911 y 171) y hospital de referencia.
- **Menú:** Orientador · Mapa y guardias · Insumos y vacunas · Radar epidemiológico · Consola de centros.
- **Modo claro / Modo oscuro:** el sistema abre en modo oscuro de alto contraste; el botón de la cabecera cambia al modo claro y recuerda tu elección.
- **Datos en vivo:** indica que la página recibe actualizaciones al instante (alertas, inventario, jornadas). Si aparece **Sin conexión en vivo**, la página sigue funcionando pero conviene recargarla más tarde.

![Pantalla de inicio: orientador](img/01-orientador.jpg)

**Usar mi ubicación.** Varias pantallas tienen este botón para recomendarte el centro más cercano. Tu navegador te pedirá permiso; la ubicación **no se guarda**. También puedes no compartirla y elegir tu parroquia en los filtros.

## 2. Orientador sanitario

El orientador responde preguntas de salud con base en **protocolos de atención primaria** y te indica a qué centro acudir.

**Cómo usarlo:**

1. Escribe tu consulta en el cuadro **Tu mensaje** (por ejemplo, "mi hijo tiene fiebre y vómitos desde ayer" o "estoy embarazada, cada cuánto voy a control"). También puedes tocar una de las consultas de ejemplo.
2. Pulsa **Enviar** o la tecla Enter. Para hacer un salto de línea usa Mayús + Enter.
3. Lee la respuesta. Incluye:
   - la **orientación**, tomada de los protocolos;
   - las **Fuentes** (el protocolo usado; *(demo)* indica contenido de demostración);
   - los **centros recomendados** si compartiste tu ubicación (botón **Compartir ubicación y repetir**);
   - el **descargo**: la información es orientativa y no sustituye a un profesional.

![Respuesta del orientador con su fuente](img/02-orientacion.jpg)

**Si describes un signo de alarma** (por ejemplo, dolor fuerte en el pecho, dificultad para respirar, sangrado en el embarazo, hinchazón de la cara con dolor de cabeza fuerte en el embarazo, convulsiones o mordedura de serpiente), el orientador responde de inmediato **POSIBLE EMERGENCIA**, indica el hospital de referencia y muestra el botón **Llamar al 911**. No esperes una respuesta en línea: acude a la emergencia.

![Respuesta ante un signo de alarma](img/03-emergencia.jpg)

**"Sin datos verificados".** Si los protocolos cargados no respaldan una orientación para tu consulta, el orientador lo dice y te recomienda acudir al ambulatorio o CDI más cercano. Es una medida de seguridad: el sistema prefiere no responder antes que inventar.

![Consulta sin protocolo que la respalde](img/04-sin-datos.jpg)

**Recomendaciones:** no escribas nombres, cédulas ni teléfonos; describe los síntomas y desde cuándo; si es para otra persona, indica su edad aproximada ("mi bebé de 4 meses").

## 3. Mapa y guardias

Muestra los centros de salud de Coro y La Vela, si están **abiertos ahora** y sus **guardias activas**.

1. Usa los filtros **Especialidad / servicio**, **Parroquia** y **Tipo de centro**, o activa **Solo abiertos ahora**.
2. Toca un centro en el mapa o en la lista para ver su detalle: horario, guardias, servicios y teléfono.
3. Colores del mapa: **verde** abierto · **azul** con emergencia · **gris** cerrado · **morado** tu ubicación.

![Mapa de centros y guardias](img/05-mapa.jpg)

Cada centro muestra cuándo actualizó sus datos por última vez. Si pasaron más de 24 horas, confirma por teléfono antes de ir.

## 4. Insumos y vacunas

Indica en qué centros hay un insumo o una vacuna.

1. Escribe el nombre en **Buscar insumo** y pulsa **Buscar**, o toca un insumo del **Catálogo de la red**.
2. Revisa la tabla: centro, distancia (si compartiste tu ubicación) y **estado**:
   - **Disponible** · **Pocas unidades** · **Agotado**.
3. Activa **Mostrar también centros sin existencia** para ver todos los centros.

![Disponibilidad de un insumo por centro](img/06-insumos.jpg)

Algunos insumos indican **Requiere orden médica**: el centro solo los entrega con la orden de un profesional. Las existencias se actualizan en vivo cuando un centro cambia su inventario.

## 5. Radar epidemiológico

Permite **reportar de forma anónima** varios casos de síntomas en tu comunidad y ver las **alertas preventivas** por parroquia.

**Qué muestra:** reportes de las últimas 24 horas, alertas abiertas, la regla del radar (una alerta se genera con **5 o más reportes similares en 500 metros dentro de 24 horas**), el mapa con las zonas en alerta, reportes por parroquia y tipo de síntomas, y las **próximas jornadas preventivas**.

![Radar epidemiológico](img/07-radar.jpg)

**Cómo reportar:**

1. En **Reportar síntomas en mi comunidad**, describe en **¿Qué síntomas ves?** lo que observas (por ejemplo, "varios vecinos con fiebre, dolor de cabeza y dolor detrás de los ojos").
2. Indica **Edad de los afectados** y cuántas **Personas**.
3. Marca tu sector con **Usar mi ubicación** o tocando el mapa.
4. Pulsa **Enviar reporte anónimo**.

Tu texto no se guarda: solo los síntomas y el sector redondeado a unos 100 metros; a los 7 días el reporte se archiva sin los detalles. Si describes un signo de alarma, el sistema te indicará acudir a emergencia. Una alerta del radar es **preventiva**: el equipo de epidemiología la valida antes de comunicar un brote.

## 6. Verificar un comprobante de entrega

Cuando un centro te entrega un insumo, te da un **comprobante con código QR**. Para comprobar que es auténtico:

1. Escanea el QR con la cámara del teléfono o con la aplicación (se abre la página de verificación), o entra en **/verificar** y escribe el código de 12 caracteres.
2. Pulsa **Verificar**.
3. El resultado indica **Comprobante válido** (insumo, cantidad, centro y fecha) o que fue **anulado** o no existe.

![Verificación de un comprobante](img/08-verificar.jpg)

El comprobante no contiene datos personales.

## 7. Aplicación Android

**Requisitos:** Android 8.0 o superior. **Instalación:** abre el archivo APK que entrega el equipo del proyecto y, si el teléfono lo pide, permite la instalación desde esa fuente.

**Permisos:** la app pide **ubicación** para encontrar el centro abierto más cercano y marcar tu sector en los reportes. Si no la concedes, usa el centro de Coro como referencia. El lector QR no necesita permiso de cámara.

**Pestañas:**

| Pestaña | Para qué sirve |
|---|---|
| **Cerca** | Centros abiertos más cercanos por GPS, con **Cómo llegar** (abre el mapa del teléfono) y **Llamar**. Avisa si los datos tienen más de 24 h. |
| **Orientar** | El mismo orientador de la web: escribe tu consulta; los signos de alarma se derivan a emergencia. |
| **Jornadas** | Próximas jornadas de vacunación y control prenatal. Recuerda llevar tu tarjeta de vacunación o carnet prenatal. |
| **Radar** | Reporte anónimo de síntomas en tu comunidad (requiere ubicación) y alertas activas, que se actualizan cada 30 segundos. |
| **Verificar** | **Escanear código QR** de un comprobante; si no puedes escanear, toca **¿No puedes escanear?** y escribe el código. |

La franja superior muestra siempre los números de emergencia.

## 8. Consola de centros (personal de salud)

La consola es solo para personal autorizado. Hay tres roles:

| Rol | Pestañas disponibles |
|---|---|
| Coordinación de ambulatorio | Guardias e inventario (solo de su centro) · Jornadas |
| Epidemiología | Jornadas · Alertas epidemiológicas · Comités y avisos · Protocolos (RAG) |
| Administración | Todas, para todos los centros |

### 8.1 Acceso

1. Pulsa **Consola de centros** en el menú.
2. Escribe tu **Correo** y **Contraseña** y pulsa **Entrar**.
3. Para salir, pulsa **Cerrar sesión**. La sesión también se cierra al cerrar la pestaña del navegador o cuando vence.

![Acceso del personal](img/09-acceso.jpg)

Las cuentas las crea la administración. No compartas tu contraseña.

### 8.2 Guardias e inventario

1. En **Centro a actualizar** elige el centro (la coordinación solo ve el suyo).
2. **Guardias:** cada fila tiene especialidad, **Inicio (hora VE)**, fin, estado (Activa, Programada o Suspendida) y nota. Usa **+ Agregar guardia** o **Quitar**, y al terminar pulsa **Guardar guardias**. Una guardia dura como máximo 72 horas. Las horas se interpretan siempre en hora de Venezuela.

![Guardias del centro](img/10-guardias.jpg)

3. **Inventario:** escribe la **Cantidad** de cada insumo y el umbral **Alerta si ≤** (cuando la cantidad baja de ese número, el estado pasa a *Pocas unidades*). El estado lo calcula el sistema. Pulsa **Guardar inventario**; el botón indica cuántos cambios hay sin guardar.

![Inventario del centro](img/11-inventario.jpg)

4. **Entregas con comprobante QR:** elige el **Insumo**, la **Cantidad** y una **Nota (opcional)** y pulsa **Registrar**. El sistema descuenta la existencia y genera un comprobante con QR que puedes **Imprimir** y entregar a la persona. En la lista se ve cuántas veces se verificó cada comprobante. Si te equivocaste, usa **Anular** e indica el motivo: la existencia vuelve al inventario.

![Entregas con comprobante QR](img/12-entregas.jpg)

No escribas datos de la persona en la nota: el comprobante no los guarda.

### 8.3 Jornadas

**Programar jornada:** elige el **Tipo**, escribe el **Título**, selecciona el **Centro** (o "Fuera de un centro" e indica el **Lugar**), marca las **Parroquias a avisar**, indica **Inicio (hora de Venezuela)** y **Fin**, y opcionalmente **Dirigida a** y **Descripción**. Con **Avisar a los comités ahora** activado, al pulsar **Programar jornada** se avisa automáticamente a los comités de salud de esas parroquias.

En la lista **Jornadas**: **Avisar a comités pendientes** envía el aviso a los comités que aún no lo recibieron; **Suspender** cancela la jornada y avisa la suspensión. Activa **Incluir pasadas y canceladas** para ver el historial.

![Programación de jornadas](img/13-jornadas.jpg)

La descripción no puede incluir medicamentos, dosis ni diagnósticos.

### 8.4 Alertas epidemiológicas

Muestra las **Alertas del radar** con sus reportes agrupados. Para gestionarlas:

1. Filtra por estado si lo necesitas (**Todos los estados**).
2. En cada alerta elige el **Nuevo estado** (Activa, En seguimiento, Cerrada o Descartada), escribe una **Nota (opcional)** y pulsa **Guardar**.
3. Abre **Historial** para ver quién cambió el estado y cuándo.

![Gestión de alertas](img/14-alertas.jpg)

Las alertas nuevas llegan en vivo y se avisan automáticamente a los comités de la parroquia.

### 8.5 Comités y avisos

- **Aviso a comités:** marca las **Parroquias**, escribe **Título** y **Mensaje** y pulsa **Enviar aviso**. El mensaje no puede incluir medicamentos, dosis ni diagnósticos; si los incluye, el sistema lo rechaza y explica por qué.
- **Bandeja de avisos:** muestra cada aviso enviado, su canal y su estado (**Enviado**, **Simulado** o **Fallido**). En *modo simulado* los avisos se registran sin salir del servidor. Los fallidos tienen **Reintentar**; **Ver mensaje** muestra el texto.
- **Comités de salud** (administración): lista de comités con sus parroquias y canales. **+ Registrar comité** abre el formulario (**Nombre**, **Parroquias**, **Canal**: Telegram, correo, webhook o registro interno, y **Destino**). **Desactivar** da de baja al comité sin borrarlo.

![Comités y bandeja de avisos](img/15-comites.jpg)

### 8.6 Protocolos (RAG)

Los protocolos son la base de conocimiento del orientador.

1. Escribe el **Título**, la **Fuente oficial** y la **Categoría**.
2. Pega el **Texto** del protocolo oficial (sin dosis de medicamentos).
3. Pulsa **Indexar protocolo**. El sistema lo divide en fragmentos y queda disponible para el orientador.
4. En **Protocolos indexados**, **Retirar** deja de usar un protocolo (se conserva para auditoría).

![Gestión de protocolos](img/16-protocolos.jpg)

Carga solo protocolos de fuentes oficiales (MPPS, OPS/OMS). Los protocolos marcados *demo* deben reemplazarse por los oficiales.

## 9. Privacidad y uso responsable

- La ciudadanía no tiene cuenta y el sistema no guarda el texto que escribe ni datos que la identifiquen.
- La ubicación solo se usa si la compartes; en los reportes se guarda redondeada a unos 100 metros.
- Los reportes se archivan a los 7 días sin sus detalles. Nada se borra de forma definitiva sin trazabilidad.
- Los comprobantes de entrega no contienen datos personales.
- El personal debe cuidar su contraseña, cerrar sesión en equipos compartidos y no escribir datos de pacientes en notas ni avisos.

## 10. Preguntas frecuentes y solución de problemas

| Situación | Qué hacer |
|---|---|
| "No hay conexión con el servidor de Coro Salud" | Revisa tu conexión a internet e inténtalo de nuevo. Si es una emergencia, llama al 911 o al 171. |
| "La ubicación está fuera del área de servicio" | El sistema cubre Coro y La Vela. Elige tu parroquia en los filtros o marca tu sector en el mapa. |
| "Estás enviando mensajes muy rápido" / "Ya enviaste varios reportes" | Hay un límite para evitar abusos (20 mensajes por minuto en el orientador; 10 reportes por hora). Espera un momento. |
| El orientador responde "Sin datos verificados" | No hay un protocolo cargado que respalde una orientación; acude al ambulatorio. Si crees que debería responder, avisa al equipo de epidemiología. |
| El navegador no pide permiso de ubicación | Revisa los permisos del sitio en la configuración del navegador, o marca tu sector en el mapa. |
| La consola me devuelve al acceso | La sesión venció o se cerró la pestaña: vuelve a entrar. |
| No puedo publicar una guardia | Revisa que termine después de empezar y que no dure más de 72 horas. |
| "No alcanza la existencia" al registrar una entrega | La cantidad supera el inventario del centro; actualiza el inventario o entrega menos unidades. |
| Un aviso aparece como **Fallido** | El canal del comité no está configurado o no respondió; corrígelo y usa **Reintentar**. |

## 11. Glosario

| Término | Significado |
|---|---|
| **Ambulatorio / CDI** | Centros de atención primaria de la red pública. |
| **Guardia** | Turno en que un centro atiende una especialidad (pediatría, medicina general, emergencia…). |
| **Bandera roja** | Signo de alarma que requiere atención inmediata en emergencia. |
| **Protocolo** | Documento oficial de atención primaria que usa el orientador para responder. |
| **RAG** | Técnica que hace que el orientador responda solo con lo que dicen los protocolos cargados. |
| **Radar epidemiológico** | Módulo que agrupa reportes similares cercanos para detectar a tiempo posibles brotes. |
| **Alerta preventiva** | Aviso automático del radar que el equipo de epidemiología debe validar. |
| **Comité de salud** | Organización comunitaria que recibe los avisos de su parroquia. |
| **Comprobante QR** | Constancia verificable de la entrega de un insumo, sin datos personales. |
| **Datos de demostración (demo)** | Centros, horarios y protocolos de prueba que deben reemplazarse por los oficiales. |

---

**Contacto del proyecto:** Grupo Coro Salud Pública IA · UNEFA Núcleo Falcón. Repositorio: `https://github.com/ArizaMan2004/coro-salud-ai`.
