import { embed, gateway } from 'ai';

export const EMBEDDING_MODEL_ID = 'openai/text-embedding-3-small';
export const EMBEDDING_DIMENSIONS = 1536;

/**
 * Local, deterministic embedding used when no external embedding provider is configured.
 *
 * It combines word tokens, canonicalised health terms, bigrams, character trigrams and
 * high-level symptom concepts. That makes near-duplicate community reports and short
 * protocol queries comparable without sending text to a third party. When an AI Gateway
 * credential is present, the production embedding model is used instead.
 */

const STOPWORDS = new Set([
  'a', 'al', 'algo', 'algun', 'alguna', 'algunas', 'alguno', 'algunos', 'ante', 'antes', 'como', 'con', 'contra',
  'cual', 'cuando', 'de', 'del', 'desde', 'donde', 'dos', 'el', 'ella', 'ellas', 'ellos', 'en', 'entre', 'era',
  'es', 'esa', 'ese', 'eso', 'esta', 'estaba', 'estado', 'estamos', 'estan', 'estar', 'estas', 'este', 'esto',
  'estos', 'fue', 'ha', 'han', 'hasta', 'hay', 'la', 'las', 'le', 'les', 'lo', 'los', 'mas', 'me', 'mi', 'mis',
  'mucho', 'muy', 'no', 'nos', 'o', 'para', 'pero', 'poco', 'por', 'porque', 'que', 'quien', 'se', 'sea', 'ser',
  'si', 'sin', 'sobre', 'son', 'su', 'sus', 'tambien', 'te', 'tengo', 'tiene', 'tienen', 'todo', 'todos', 'tu',
  'tus', 'un', 'una', 'unas', 'uno', 'unos', 'y', 'ya', 'yo', 'siento', 'presenta', 'presento', 'desde', 'hace',
]);

const SYNONYMS: Record<string, string> = {
  calentura: 'fiebre', calenturas: 'fiebre', febril: 'fiebre', fiebre: 'fiebre', temperatura: 'fiebre',
  tos: 'tos', tosiendo: 'tos', toser: 'tos', carraspera: 'tos', catarro: 'respiratorio', gripe: 'respiratorio',
  resfriado: 'respiratorio', congestion: 'respiratorio', garganta: 'respiratorio', nasal: 'respiratorio',
  flema: 'respiratorio', moco: 'respiratorio', estornudo: 'respiratorio',
  respirar: 'respiracion', respiracion: 'respiracion', respiro: 'respiracion', ahogo: 'respiracion',
  asfixia: 'respiracion', sofoco: 'respiracion', pecho: 'pecho', toracico: 'pecho',
  diarrea: 'diarrea', diarreico: 'diarrea', evacuaciones: 'diarrea', heces: 'diarrea', deposiciones: 'diarrea',
  liquida: 'diarrea', liquidas: 'diarrea',
  vomito: 'vomito', vomitar: 'vomito', vómito: 'vomito', nauseas: 'vomito', nausea: 'vomito',
  dolor: 'dolor', cefalea: 'cabeza', migrana: 'cabeza', cabeza: 'cabeza', jaqueca: 'cabeza',
  estomago: 'abdominal', abdominal: 'abdominal', barriga: 'abdominal', panza: 'abdominal', colico: 'abdominal',
  mosquito: 'vector', mosquitos: 'vector', zancudo: 'vector', zancudos: 'vector', criadero: 'vector',
  criaderos: 'vector', dengue: 'vector', picadura: 'vector', agua: 'agua', charco: 'agua', charcos: 'agua',
  deshidratacion: 'deshidratacion', deshidratado: 'deshidratacion', sed: 'deshidratacion',
  mareo: 'mareo', mareado: 'mareo', vertigo: 'mareo', desmayo: 'conciencia', desmayado: 'conciencia',
  conciencia: 'conciencia', convulsion: 'convulsion', convulsiones: 'convulsion',
  sangrado: 'sangrado', sangre: 'sangrado', hemorragia: 'sangrado',
  embarazo: 'embarazo', embarazada: 'embarazo', gestante: 'embarazo', prenatal: 'embarazo',
  nino: 'nino', ninos: 'nino', nina: 'nino', ninas: 'nino', pediatrico: 'nino', bebe: 'nino', lactante: 'nino',
  adulto: 'adulto', adulta: 'adulto', adulto_mayor: 'adulto', anciano: 'adulto', abuelo: 'adulto',
  vacuna: 'vacuna', vacunas: 'vacuna', vacunacion: 'vacuna', inmunizacion: 'vacuna',
  hipertension: 'hipertension', presion: 'hipertension', tension: 'hipertension',
  ansiedad: 'mental', depresion: 'mental', tristeza: 'mental', estres: 'mental', insomnio: 'mental',
  alimento: 'alimento', alimentos: 'alimento', comida: 'alimento', higiene: 'higiene', manos: 'higiene',
  sol: 'calor', calor: 'calor', golpe_calor: 'calor',
};

const CONCEPTS: Array<{ name: string; terms: string[] }> = [
  { name: 'febril', terms: ['fiebre', 'calentura', 'temperatura', 'febril'] },
  { name: 'respiratorio', terms: ['tos', 'gripe', 'catarro', 'resfriado', 'congestion', 'garganta', 'respirar', 'ahogo', 'flema', 'pecho'] },
  { name: 'gastrointestinal', terms: ['diarrea', 'vomito', 'nausea', 'evacuacion', 'abdominal', 'estomago', 'barriga', 'deshidratacion'] },
  { name: 'vectorial', terms: ['mosquito', 'zancudo', 'criadero', 'dengue', 'picadura', 'charco', 'agua estancada'] },
  { name: 'neurologico', terms: ['cabeza', 'cefalea', 'migrana', 'mareo', 'convulsion', 'desmayo', 'conciencia'] },
  { name: 'emergencia', terms: ['dolor de pecho', 'dificultad para respirar', 'sangrado abundante', 'cara caida', 'no puede respirar', 'perdida de conciencia'] },
  { name: 'materno', terms: ['embarazo', 'embarazada', 'gestante', 'prenatal', 'parto'] },
  { name: 'pediatrico', terms: ['nino', 'nina', 'bebe', 'lactante', 'pediatrico', 'infantil'] },
  { name: 'vacunacion', terms: ['vacuna', 'vacunacion', 'inmunizacion', 'toxoide'] },
  { name: 'cronico', terms: ['hipertension', 'presion alta', 'diabetes', 'cronico', 'adulto mayor'] },
  { name: 'mental', terms: ['ansiedad', 'depresion', 'tristeza', 'estres', 'insomnio', 'suicidio'] },
  { name: 'agua_alimentos', terms: ['agua segura', 'alimento', 'comida', 'higiene', 'manos', 'cloro', 'hervir'] },
  { name: 'calor', terms: ['sol', 'calor', 'deshidratacion', 'golpe de calor'] },
];

export function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function stem(token: string): string {
  if (token.length > 6 && token.endsWith('ciones')) return `${token.slice(0, -6)}cion`;
  if (token.length > 5 && token.endsWith('mente')) return token.slice(0, -5);
  if (token.length > 4 && token.endsWith('es')) return token.slice(0, -2);
  if (token.length > 4 && token.endsWith('s')) return token.slice(0, -1);
  return token;
}

function fnv1a(value: string): number {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index++) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function addFeature(vector: number[], feature: string, weight: number): void {
  const hash = fnv1a(feature);
  const index = hash % EMBEDDING_DIMENSIONS;
  const sign = fnv1a(`${feature}#sign`) % 2 === 0 ? 1 : -1;
  vector[index] += sign * weight;
}

export function localEmbedding(text: string): number[] {
  const normalized = normalizeText(text);
  const rawTokens = normalized.split(' ').filter(Boolean);
  const tokens = rawTokens.filter(token => token.length > 1 && !STOPWORDS.has(token)).map(stem);
  const canonical = tokens.map(token => SYNONYMS[token] ?? token).filter(token => !STOPWORDS.has(token));
  const vector = new Array<number>(EMBEDDING_DIMENSIONS).fill(0);

  for (const token of tokens) addFeature(vector, `w:${token}`, 1);
  for (const token of canonical) addFeature(vector, `c:${token}`, 1.8);
  for (let index = 0; index < canonical.length - 1; index++) {
    addFeature(vector, `b:${canonical[index]}_${canonical[index + 1]}`, 0.6);
  }
  for (const token of tokens) {
    if (token.length < 5) continue;
    for (let index = 0; index <= token.length - 3; index++) {
      addFeature(vector, `t:${token.slice(index, index + 3)}`, 0.18);
    }
  }
  for (const concept of CONCEPTS) {
    if (concept.terms.some(term => normalized.includes(term))) addFeature(vector, `k:${concept.name}`, 4);
  }

  const norm = Math.sqrt(vector.reduce((sum, value) => sum + value * value, 0));
  return norm ? vector.map(value => value / norm) : vector;
}

let warnedAboutFallback = false;

export async function createEmbedding(text: string): Promise<number[]> {
  const credential = process.env.AI_GATEWAY_API_KEY ?? process.env.VERCEL_OIDC_TOKEN;
  if (!credential) {
    if (!warnedAboutFallback) {
      warnedAboutFallback = true;
      console.info('Embedding local determinista activo (sin AI_GATEWAY_API_KEY).');
    }
    return localEmbedding(text);
  }
  try {
    const { embedding } = await embed({
      model: gateway.embeddingModel(EMBEDDING_MODEL_ID),
      value: text,
      maxRetries: 1,
    });
    return embedding;
  } catch (error) {
    if (!warnedAboutFallback) {
      warnedAboutFallback = true;
      console.warn(`Embedding remoto no disponible; se usa el local. ${error instanceof Error ? error.message : ''}`.trim());
    }
    return localEmbedding(text);
  }
}
