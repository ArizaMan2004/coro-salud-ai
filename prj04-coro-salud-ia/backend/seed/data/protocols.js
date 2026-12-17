/**
 * Protocolos de DEMOSTRACIÓN para el RAG: resúmenes preventivos redactados por el equipo
 * a partir de páginas públicas de la OPS (tomados del repositorio anterior) más dos
 * guías de orientación propias. NO son protocolos oficiales del MPPS: se marcan isDemo
 * y deben reemplazarse por los documentos oficiales antes de producción.
 * Ninguno contiene nombres de fármacos ni dosis. `version` cambia cuando cambia el texto:
 * el seed retira (borrado lógico) la versión anterior y vuelve a indexar.
 */
const OPS = 'OPS (resumen preventivo del equipo)';

export const PROTOCOLS = [
  {
    title: 'Prevención comunitaria del dengue y control de criaderos',
    category: 'ENFERMEDADES_VECTORIALES',
    source: OPS,
    url: 'https://www.paho.org/es/temas/dengue',
    text: `La prevención del dengue se basa en eliminar los recipientes que acumulan agua y en mantener tapados los depósitos de uso doméstico. Revisa semanalmente patios, canaletas, tanques y objetos en desuso; coordina con las autoridades sanitarias locales las jornadas de eliminación de criaderos.

Usa ropa de manga larga y repelente autorizado según las indicaciones del personal de salud. La fiebre con dolor de cabeza, dolor detrás de los ojos y dolor de cuerpo debe ser evaluada en el ambulatorio más cercano; mantente hidratado mientras acudes.

Si una persona presenta fiebre con dolor abdominal intenso, vómitos persistentes, sangrado de encías o nariz, somnolencia o dificultad para mantenerse hidratada, debe acudir de inmediato a un centro asistencial con emergencia.`,
  },
  {
    title: 'Prevención de la enfermedad diarreica aguda y deshidratación',
    category: 'GASTROINTESTINAL',
    source: OPS,
    url: 'https://www.paho.org/es/temas/enfermedades-diarreicas',
    text: `Lávate las manos con agua y jabón antes de preparar alimentos, antes de comer y después de usar el baño. Consume agua segura, lava frutas y verduras y mantén los alimentos refrigerados. La higiene de manos y el agua segura son las medidas preventivas más importantes en el hogar y en la comunidad.

Ante diarrea o vómitos es importante ofrecer líquidos con frecuencia para evitar la deshidratación, en especial a niños pequeños y personas mayores. En el ambulatorio pueden orientarte sobre la rehidratación oral.

Ante diarrea persistente, vómitos repetidos, sangre en las evacuaciones o signos de deshidratación como boca muy seca, ojos hundidos o poca orina, acude al centro de salud para valoración individual.`,
  },
  {
    title: 'Higiene respiratoria y prevención de infecciones respiratorias',
    category: 'RESPIRATORIO',
    source: OPS,
    url: 'https://www.paho.org/es/temas/influenza',
    text: `Cubre la boca y la nariz al toser o estornudar, lávate las manos con frecuencia y ventila los espacios cerrados. Evita acudir a lugares concurridos si hay síntomas respiratorios como tos, mocos o dolor de garganta, y mantén el esquema de vacunación al día.

La tos con fiebre que dura varios días, o la tos en niños pequeños y adultos mayores, debe ser evaluada en el ambulatorio. Algunos ambulatorios y CDI cuentan con servicio de nebulización cuando el personal de salud lo indica.

Las personas con dificultad para respirar, labios morados o dolor en el pecho deben buscar atención de emergencia de inmediato.`,
  },
  {
    title: 'Vacunación según el esquema nacional',
    category: 'VACUNACION',
    source: OPS,
    url: 'https://www.paho.org/es/temas/inmunizacion',
    version: 'demo-2026.2',
    text: `Las vacunas del esquema nacional (Programa Ampliado de Inmunizaciones) son gratuitas en los ambulatorios, CDI y vacunatorios públicos. Las vacunas protegen a tu bebé y a la comunidad contra enfermedades graves que se pueden prevenir.

Hay que vacunar al bebé desde que nace: el esquema de vacunación de los niños empieza al nacer y continúa, entre otras edades, a los 2, 4 y 6 meses y al cumplir el año, con refuerzos en los años siguientes. Qué vacunas le tocan a tu hijo en cada visita lo indica el personal del vacunatorio según su edad y su tarjeta de vacunación, por eso conviene ir en las fechas que te anotan.

Lleva siempre la tarjeta de vacunación del niño y tu documento de identidad. Guarda la tarjeta en un lugar seguro: es el registro de las vacunas aplicadas y la piden en la escuela y en las consultas.

Los adultos también se vacunan. Ante una herida con objetos sucios u oxidados, consulta en el ambulatorio si tu protección contra el tétanos está al día. Durante el embarazo hay vacunas recomendadas que protegen a la madre y al bebé: pregunta por ellas en tu control prenatal. Las jornadas de vacunación de tu parroquia se publican en la sección Jornadas.`,
  },
  {
    title: 'Vacunas atrasadas, tarjeta perdida y cuándo posponer una vacuna',
    category: 'VACUNACION',
    source: OPS,
    url: 'https://www.paho.org/es/temas/inmunizacion',
    version: 'demo-2026.2',
    text: `Si a tu hijo se le pasó la fecha de una vacuna o tiene vacunas atrasadas, no hace falta empezar el esquema de nuevo. Acude al vacunatorio con la tarjeta de vacunación: el personal revisa qué vacunas faltan y completa el esquema según la edad del niño. Mientras antes se pongan al día las vacunas atrasadas, antes queda protegido.

Si perdiste la tarjeta de vacunación, ve al vacunatorio o ambulatorio donde vacunaron al niño: allí pueden revisar sus registros y entregarte una tarjeta nueva. Si no hay registro, el personal de salud evalúa qué vacunas aplicar según la edad.

Un resfriado leve o una gripe sin fiebre, con mocos o tos, por lo general no impiden vacunar a un bebé o a un niño: el personal del vacunatorio lo evalúa en el momento. Si tiene fiebre alta o está muy decaído, la vacuna se pospone hasta que se recupere, y conviene llevarlo primero a consulta en el ambulatorio.`,
  },
  {
    title: 'Reacciones después de vacunar: qué es normal y cuándo consultar',
    category: 'VACUNACION',
    source: OPS,
    url: 'https://www.paho.org/es/temas/inmunizacion',
    version: 'demo-2026.2',
    text: `Después de la vacuna es normal que el bebé o el niño tenga dolor, enrojecimiento o una pequeña hinchazón en el sitio de la vacuna, fiebre baja, irritabilidad o más sueño durante uno o dos días. Estas reacciones leves pasan solas.

Después de vacunar, mantén al niño con ropa ligera, ofrécele pecho o líquidos con más frecuencia y vigila cómo come y duerme. No le des medicamentos sin indicación del personal de salud.

Consulta en el ambulatorio si después de la vacuna la fiebre dura más de dos días, si el enrojecimiento o la hinchazón siguen creciendo o si el niño está más decaído de lo habitual.

Acude de inmediato a la emergencia si después de la vacuna el niño tiene dificultad para respirar, hinchazón de la cara o los labios, convulsiones, llanto inconsolable por varias horas, fiebre muy alta o está muy somnoliento.`,
  },
  {
    title: 'Control prenatal y señales de alarma en el embarazo',
    category: 'MATERNO_INFANTIL',
    source: OPS,
    url: 'https://www.paho.org/es/temas/salud-materna',
    version: 'demo-2026.2',
    text: `El control prenatal debe empezar apenas sepas que estás embarazada, idealmente antes de las 12 semanas de embarazo. Es gratuito en los ambulatorios y CDI que ofrecen control prenatal.

Durante el embarazo la Organización Mundial de la Salud recomienda al menos ocho controles prenatales. El equipo de salud te indica cada cuánto volver al control según tus semanas de embarazo; las consultas se hacen más seguidas en los últimos meses.

En el control prenatal se revisan tu peso, tu tensión arterial y el crecimiento y los latidos del bebé. También te indican exámenes de sangre y de orina, el ecosonograma, las vacunas recomendadas en el embarazo y los suplementos que necesites. Lleva siempre tu carnet o tarjeta de control prenatal.

Señales de alarma en el embarazo que requieren atención inmediata en la emergencia: sangrado vaginal, salida de líquido, dolor abdominal intenso, fiebre, dolor de cabeza fuerte con visión borrosa, hinchazón repentina de la cara o las manos, convulsiones o disminución de los movimientos del bebé.`,
  },
  {
    title: 'Alimentación y cuidados durante el embarazo',
    category: 'MATERNO_INFANTIL',
    source: OPS,
    url: 'https://www.paho.org/es/temas/salud-materna',
    version: 'demo-2026.2',
    text: `En el embarazo conviene comer variado: frutas, verduras, granos, cereales y proteínas como huevos, pescado, pollo o carne bien cocidos. Toma agua potable o hervida durante el día y lava bien los alimentos.

Durante el embarazo evita el alcohol, el cigarrillo y otras drogas, y no te automediques: cualquier tratamiento debe indicarlo el personal de salud. Descansa, mantén actividad física suave si el equipo de salud no indica lo contrario y asiste a todos tus controles prenatales.

Si en el embarazo se te hinchan un poco los pies y los tobillos al final del día, es algo frecuente: descansa con los pies en alto y coméntalo en tu próximo control prenatal; pero si la hinchazón es repentina, aparece en la cara o las manos, o viene con dolor de cabeza fuerte o visión borrosa, acude de inmediato a la emergencia.

Las náuseas y los vómitos leves son comunes en los primeros meses del embarazo; come porciones pequeñas con más frecuencia. Si los vómitos no te dejan comer ni beber, consulta en el ambulatorio.`,
  },
  {
    title: 'Prevención y control de la hipertensión arterial',
    category: 'CRONICOS',
    source: OPS,
    url: 'https://www.paho.org/es/temas/hipertension',
    text: `La prevención y el control de la hipertensión incluyen reducir el consumo de sal, mantener una alimentación equilibrada, realizar actividad física regular y evitar el tabaco.

Las personas con diagnóstico de hipertensión deben asistir a sus controles y seguir las indicaciones del equipo de salud; no deben suspender ni modificar un tratamiento por cuenta propia. Si hay dolor en el pecho, dificultad para respirar o pérdida de conciencia, busca atención de emergencia.`,
  },
  {
    title: 'Agua segura, higiene de alimentos y prevención en el hogar',
    category: 'GASTROINTESTINAL',
    source: OPS,
    url: 'https://www.paho.org/es/temas/agua-saneamiento-higiene',
    text: `Consume agua potable o agua hervida y enfriada; si no es posible, sigue las indicaciones de la autoridad sanitaria local. Lava las manos antes de manipular alimentos, lava frutas y verduras con agua segura y cocina bien los alimentos de origen animal.

Mantén la basura tapada y elimina los encharcamientos alrededor de la vivienda para reducir riesgos sanitarios.`,
  },
  {
    title: 'Prevención del golpe de calor y deshidratación',
    category: 'TRIAJE',
    source: OPS,
    url: 'https://www.paho.org/es/temas/cambio-climatico-salud',
    text: `En días de calor intenso, hidrátate con frecuencia, usa ropa ligera y permanece en espacios frescos o bajo sombra. Evita la exposición prolongada al sol entre las 10 de la mañana y las 4 de la tarde y presta especial atención a niños, personas mayores y personas con enfermedades crónicas.

Confusión, piel muy caliente, desmayo o ausencia de sudoración son señales de emergencia: acude de inmediato a un centro asistencial.`,
  },
  {
    title: 'Cuidado de la salud mental y apoyo comunitario',
    category: 'TRIAJE',
    source: OPS,
    url: 'https://www.paho.org/es/temas/salud-mental',
    text: `Mantén rutinas de sueño, alimentación y actividad física, y busca apoyo en familiares, amigos o grupos comunitarios cuando sientas malestar emocional. Escuchar sin juzgar y facilitar el acceso a un profesional de salud mental son acciones de apoyo importantes.

Si una persona expresa ideas de hacerse daño o de quitarse la vida, no la dejes sola y busca ayuda urgente en un servicio de salud o a través de las líneas de emergencia.`,
  },
  {
    title: 'Señales de alarma que requieren atención de emergencia',
    category: 'TRIAJE',
    source: OPS,
    url: 'https://www.paho.org/es/temas/emergencias-salud',
    text: `Dolor intenso en el pecho, dificultad para respirar, pérdida de conciencia, convulsiones, sangrado abundante, debilidad súbita de un lado del cuerpo, dificultad para hablar o fiebre con rigidez de cuello requieren atención inmediata.

No esperes una respuesta en línea ni te automediques: acude al servicio de emergencia más cercano o contacta los números locales de emergencia. Esta información es preventiva y no sustituye la valoración de un profesional.`,
  },
  {
    title: 'Fiebre en niñas y niños: cuándo y dónde consultar',
    category: 'PEDIATRIA',
    source: 'Equipo Coro Salud Pública IA (guía de orientación, pendiente de validación MPPS)',
    text: `La fiebre en niñas y niños es frecuente y suele acompañar a infecciones respiratorias o virales. Mantén al niño con ropa ligera, ofrécele líquidos con frecuencia y vigila cómo come, juega y duerme.

Lleva al niño a consulta pediátrica en el ambulatorio si la fiebre dura más de dos días, si hay tos persistente, diarrea, vómitos, ronchas en la piel o si notas que está más decaído de lo habitual. No le des medicamentos sin indicación del personal de salud.

Acude de inmediato a la emergencia si es un bebé menor de tres meses con fiebre, si tiene dificultad para respirar, convulsiones, manchas moradas en la piel, rigidez de cuello, no quiere comer ni beber o está muy somnoliento.`,
  },
  {
    title: 'Mordeduras de serpiente: qué hacer mientras llegas a la emergencia',
    category: 'ACCIDENTES_OFIDICOS',
    source: 'Equipo Coro Salud Pública IA (guía de orientación, pendiente de validación MPPS)',
    text: `Toda mordedura de serpiente es una emergencia y debe atenderse en un hospital que disponga de suero antiofídico; en Coro el centro de referencia es el Hospital Universitario Dr. Alfredo Van Grieken.

Mantén a la persona calmada y en reposo, con la extremidad afectada quieta y a la altura del corazón, y retira anillos o prendas ajustadas. No hagas torniquetes, no cortes ni succiones la herida y no apliques remedios caseros. Traslada a la persona de inmediato al hospital.`,
  },
];
