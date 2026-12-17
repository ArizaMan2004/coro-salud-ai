/**
 * Diccionario clínico básico en español venezolano → concepto canónico.
 * Lo usan el embedder local (para que "calentura" y "fiebre" se parezcan),
 * el clasificador de reportes y el enrutador de intenciones.
 * Frases normalizadas (sin acentos). El orden importa: frases largas primero.
 */
export const CONCEPTS = {
  fiebre: ['fiebre', 'calentura', 'temperatura alta', 'febril', 'tiene temperatura', 'hirviendo'],
  escalofrios: ['escalofrio', 'escalofrios', 'temblores de frio'],
  cefalea: ['dolor de cabeza', 'duele la cabeza', 'duele mucho la cabeza', 'cefalea', 'jaqueca', 'migrana'],
  dolor_ocular: ['dolor de ojos', 'detras de los ojos', 'duelen los ojos', 'dolor retroocular', 'dolor en los ojos', 'atras de los ojos', 'y de ojos', 'y de los ojos', 'y los ojos', 'duelen los ojos', 'arden los ojos'],
  mialgia: ['dolor muscular', 'dolores musculares', 'dolor de cuerpo', 'duele el cuerpo', 'dolor en el cuerpo', 'dolor de huesos', 'duelen los huesos', 'dolor en las articulaciones', 'dolor de coyunturas', 'artralgia', 'quebrantamiento'],
  erupcion: ['ronchas', 'erupcion', 'sarpullido', 'salpullido', 'manchas rojas', 'brote en la piel', 'puntos rojos', 'rash'],
  picazon: ['picazon', 'comezon', 'pica la piel', 'rasquina'],
  diarrea: ['diarrea', 'evacuaciones liquidas', 'heces liquidas', 'suelto del estomago', 'evacuando mucho', 'evacuaciones frecuentes', 'colitis'],
  vomito: ['vomito', 'vomitos', 'vomitando', 'vomita', 'devolviendo la comida'],
  nausea: ['nausea', 'nauseas', 'ganas de vomitar', 'asco', 'mareo'],
  dolor_abdominal: ['dolor de barriga', 'dolor de estomago', 'dolor abdominal', 'duele la barriga', 'duele el estomago', 'colico', 'colicos', 'retortijones'],
  deshidratacion: ['deshidratado', 'deshidratada', 'deshidratacion', 'mucha sed', 'boca seca'],
  tos: ['tos', 'tosiendo', 'tose mucho', 'tos seca', 'tos con flema', 'flema'],
  congestion: ['mocos', 'congestion', 'nariz tapada', 'secrecion nasal', 'estornudos', 'gripe', 'resfriado', 'catarro', 'gripa'],
  dolor_garganta: ['dolor de garganta', 'duele la garganta', 'garganta irritada', 'amigdalas'],
  disnea: ['dificultad para respirar', 'falta de aire', 'pecho apretado', 'silbido en el pecho', 'asma', 'ahogo', 'ahogado'],
  malestar: ['malestar general', 'decaido', 'decaida', 'cansancio', 'debilidad', 'sin fuerzas', 'fatiga'],
  hinchazon: ['hinchazon', 'hinchado', 'hinchada', 'hinchados', 'hinchadas', 'se me hinchan', 'se le hinchan', 'hinchan', 'hinchen', 'pies inflamados', 'piernas inflamadas', 'edema', 'retencion de liquido', 'retencion de liquidos'],
  herida: ['herida', 'cortada', 'corte', 'raspon', 'clavo', 'quemadura'],
  mordedura: ['mordedura', 'mordio', 'picada', 'pico una'],
  embarazo: ['embarazada', 'embarazo', 'gestante', 'encinta', 'prenatal'],
  ninos: ['nino', 'nina', 'ninos', 'bebe', 'hijo', 'hija', 'pediatra', 'pediatria', 'lactante', 'infantil'],
  vacuna: ['vacuna', 'vacunas', 'vacunar', 'vacunacion', 'toxoide', 'inmunizacion', 'refuerzo'],
  nebulizacion: ['nebulizar', 'nebulizacion', 'nebulizaciones', 'nebulizador', 'inhalador'],
};

/** Grupos de síntomas para clasificar reportes comunitarios. */
export const SYMPTOM_CATEGORY_CONCEPTS = {
  FEBRIL: ['fiebre', 'escalofrios', 'cefalea', 'dolor_ocular', 'mialgia', 'malestar'],
  GASTROINTESTINAL: ['diarrea', 'vomito', 'nausea', 'dolor_abdominal', 'deshidratacion'],
  RESPIRATORIO: ['tos', 'congestion', 'dolor_garganta', 'disnea'],
  ERUPTIVO: ['erupcion', 'picazon'],
};

const ENTRIES = Object.entries(CONCEPTS)
  .flatMap(([concept, phrases]) => phrases.map((p) => [concept, p]))
  .sort((a, b) => b[1].length - a[1].length);

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const MATCHERS = ENTRIES.map(([concept, phrase]) => [concept, new RegExp(`\\b${escape(phrase)}\\b`)]);

/** Conceptos presentes en un texto ya normalizado. */
export function extractConcepts(normalizedText) {
  const found = new Set();
  for (const [concept, re] of MATCHERS) if (re.test(normalizedText)) found.add(concept);
  return [...found];
}

/** Clasifica un conjunto de conceptos en una categoría de síntomas. */
export function classifySymptoms(concepts) {
  let best = 'OTRO';
  let bestScore = 0;
  for (const [category, list] of Object.entries(SYMPTOM_CATEGORY_CONCEPTS)) {
    // fiebre pesa doble en FEBRIL: es el signo guía de dengue/chikungunya/zika
    const score = list.reduce((acc, c) => acc + (concepts.includes(c) ? (c === 'fiebre' && category === 'FEBRIL' ? 2 : 1) : 0), 0);
    if (score > bestScore) {
      best = category;
      bestScore = score;
    }
  }
  return best;
}
