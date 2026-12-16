/**
 * Protocolos de DEMOSTRACIÓN para el RAG: resúmenes preventivos redactados por el equipo
 * a partir de páginas públicas de la OPS (tomados del repositorio anterior) más dos
 * guías de orientación propias. NO son protocolos oficiales del MPPS: se marcan isDemo
 * y deben reemplazarse por los documentos oficiales antes de producción.
 * Ninguno contiene nombres de fármacos ni dosis.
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
    text: `Revisa la tarjeta de vacunación con el personal del centro de salud y completa las dosis que correspondan según la edad y el esquema nacional. Mantén la tarjeta en un lugar seguro y lleva un registro de las fechas de aplicación.

La vacunación protege a la persona y a la comunidad. Ante una herida con objetos sucios u oxidados, consulta en el ambulatorio si tu protección contra el tétanos está al día. Ante dudas sobre una vacuna, consulta con el equipo de salud del ambulatorio más cercano.`,
  },
  {
    title: 'Control prenatal y señales de alarma en el embarazo',
    category: 'MATERNO_INFANTIL',
    source: OPS,
    url: 'https://www.paho.org/es/temas/salud-materna',
    text: `El control prenatal debe iniciarse temprano y mantenerse periódicamente en el centro de salud. Se recomienda alimentación variada, hidratación, actividad física adaptada y asistencia a las consultas programadas.

Sangrado vaginal, dolor abdominal intenso, fiebre, salida de líquido o disminución de los movimientos del bebé son señales que requieren atención inmediata en un establecimiento de salud.`,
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
