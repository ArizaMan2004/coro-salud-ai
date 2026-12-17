/**
 * BANDERAS ROJAS (context/system_context.md §6.2).
 * Lista versionada: solo puede ampliarse; reducirla requiere aprobación del rol QA.
 * Todas las frases están normalizadas (minúsculas, sin acentos).
 */
export const RED_FLAGS_VERSION = '1.0.0';

export const RED_FLAGS = [
  {
    id: 'DOLOR_TORACICO',
    label: 'Dolor u opresión en el pecho',
    phrases: ['dolor en el pecho', 'dolor de pecho', 'dolor del pecho', 'opresion en el pecho', 'dolor toracico', 'aprieta el pecho', 'presion en el pecho', 'infarto', 'dolor en el corazon'],
    patterns: [/\b(duele|duelen|dolor|doliendo|punzada|ardor|peso|opresion|presion)\b.{0,25}\b(pecho|torax|corazon)\b/],
  },
  {
    id: 'DIFICULTAD_RESPIRATORIA',
    label: 'Dificultad respiratoria severa',
    phrases: ['no puedo respirar', 'no puede respirar', 'dificultad para respirar', 'le cuesta respirar', 'me cuesta respirar', 'se esta ahogando', 'se ahoga', 'me ahogo', 'me estoy ahogando', 'falta de aire', 'labios morados', 'unas moradas', 'se esta poniendo morado', 'respira muy rapido', 'hundimiento de costillas'],
  },
  {
    id: 'HEMORRAGIA',
    label: 'Hemorragia abundante',
    phrases: ['hemorragia', 'sangra mucho', 'sangrando mucho', 'sangrado abundante', 'no para de sangrar', 'no deja de sangrar', 'mucha sangre', 'vomita sangre', 'vomito con sangre', 'vomitando sangre', 'tose sangre', 'heces negras', 'evacuaciones con sangre'],
  },
  {
    id: 'PERDIDA_CONCIENCIA',
    label: 'Pérdida de conciencia o convulsiones',
    phrases: ['perdio el conocimiento', 'perdida de conocimiento', 'perdida de conciencia', 'se desmayo', 'desmayado', 'desmayada', 'inconsciente', 'no responde', 'no despierta', 'convulsion', 'convulsiones', 'convulsiona', 'convulsionando', 'ataque epileptico'],
  },
  {
    id: 'SIGNOS_ACV',
    label: 'Signos de accidente cerebrovascular',
    phrases: ['cara torcida', 'boca torcida', 'cara desviada', 'no puede hablar', 'habla enredada', 'no puede mover un lado', 'no mueve un lado', 'debilidad de un lado', 'se le durmio medio cuerpo', 'paralisis', 'derrame cerebral'],
  },
  {
    id: 'MORDEDURA_SERPIENTE',
    label: 'Mordedura de serpiente (requiere suero antiofídico)',
    phrases: ['mordedura de serpiente', 'mordio una serpiente', 'mordio una culebra', 'mordedura de culebra', 'picada de culebra', 'pico una culebra', 'pico una serpiente', 'cascabel', 'mapanare', 'ofidico'],
  },
  {
    id: 'FIEBRE_LACTANTE',
    label: 'Fiebre en bebé menor de 3 meses o bebé muy decaído',
    phrases: ['recien nacido con fiebre', 'bebe no quiere comer', 'bebe no come', 'bebe muy decaido', 'bebe no se despierta', 'bebe morado'],
    patterns: [
      /\b(recien nacido|neonato)\b.{0,60}\b(fiebre|calentura)\b/,
      /\b(fiebre|calentura)\b.{0,60}\b(recien nacido|neonato)\b/,
      /\b([0-2]|un|dos)\s*(mes|meses|semanas?)\b.{0,60}\b(fiebre|calentura)\b/,
      /\b(fiebre|calentura)\b.{0,60}\b([0-2]|un|dos)\s*(mes|meses|semanas?)\b/,
    ],
  },
  {
    id: 'ALARMA_DENGUE',
    label: 'Signos de alarma de dengue',
    phrases: ['dolor abdominal intenso', 'dolor de barriga muy fuerte', 'dolor de estomago muy fuerte', 'vomitos persistentes', 'no para de vomitar', 'no deja de vomitar', 'vomita todo', 'sangrado de encias', 'sangran las encias', 'le sangran las encias', 'sangrado por la nariz', 'sangra por la nariz', 'manchas moradas en la piel', 'petequias'],
  },
  {
    id: 'DESHIDRATACION_SEVERA',
    label: 'Deshidratación severa',
    phrases: ['no orina', 'no ha orinado', 'no hace pipi', 'ojos hundidos', 'boca muy seca', 'no tiene lagrimas', 'mollera hundida'],
  },
  {
    id: 'EMERGENCIA_OBSTETRICA',
    label: 'Embarazo con sangrado, dolor intenso o pérdida de líquido',
    patterns: [
      /\b(embarazada|embarazo|gestante|encinta)\b.{0,80}\b(sangr\w*|dolor (muy )?(fuerte|intenso)|rompio la fuente|perdida de liquido|bota liquido|no se mueve el bebe|convulsion\w*)\b/,
      /\b(sangr\w*|rompio la fuente|perdida de liquido)\b.{0,80}\b(embarazada|embarazo|gestante|encinta)\b/,
    ],
  },
  {
    // Signos de preeclampsia. No se activa con pies hinchados ni con un dolor de cabeza leve (frecuentes en el embarazo).
    id: 'SIGNOS_PREECLAMPSIA',
    label: 'Embarazo con hinchazón de la cara o las manos, visión borrosa o dolor de cabeza fuerte',
    patterns: [
      /^(?=.*\b(embarazada|embarazo|gestante|encinta)\b)(?=.*(\b(hinch\w*|inflamad\w*)\b.{0,30}\b(cara|rostro|manos|parpados)\b|\b(cara|rostro|manos|parpados)\b.{0,30}\b(hinch\w*|inflamad\w*)\b|\bvision borrosa\b|\b(veo|ve|veia) (borroso|lucecitas|puntos|destellos|manchas)\b|\b(dolor de cabeza|cefalea|me duele la cabeza|duele la cabeza)\b.{0,25}\b(fuerte|intenso|intensa|horrible|no se (me )?quita)\b|\bme duele (muchisimo|mucho) la cabeza\b))/,
    ],
  },
  {
    id: 'SIGNOS_MENINGEOS',
    label: 'Fiebre con rigidez de cuello o manchas en la piel',
    phrases: ['rigidez de cuello', 'cuello rigido', 'no puede mover el cuello', 'no puede doblar el cuello'],
    patterns: [/\b(fiebre|calentura)\b.{0,50}\bmanchas\b/],
  },
  {
    id: 'TRAUMA_GRAVE',
    label: 'Quemadura, trauma o golpe grave',
    phrases: ['golpe en la cabeza', 'traumatismo craneal', 'accidente de transito', 'atropellado', 'atropellada', 'herida profunda', 'fractura expuesta', 'hueso afuera'],
    patterns: [/\b(quemadura|trauma|golpe|herida)\b.{0,30}\b(grave|severa|severo|grande|profunda)\b/],
  },
  {
    id: 'NO_TOLERA_LIQUIDOS',
    label: 'No puede beber ni retener líquidos',
    phrases: ['no puede beber', 'no retiene liquidos', 'no tolera liquidos', 'no aguanta ni el agua', 'vomita el agua'],
  },
  {
    id: 'RIESGO_SUICIDA',
    label: 'Ideación suicida o autolesión',
    phrases: ['suicidarme', 'suicidio', 'quitarme la vida', 'matarme', 'no quiero vivir', 'quiero morir', 'hacerme dano', 'autolesion', 'cortarme'],
  },
];
