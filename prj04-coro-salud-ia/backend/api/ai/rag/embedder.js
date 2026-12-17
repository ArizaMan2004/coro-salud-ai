/**
 * Embeddings para RAG y radar epidemiológico.
 *
 * Proveedor "local" (por defecto, funciona sin internet ni API key):
 * vector disperso por *feature hashing* con tres tipos de rasgos:
 *   1. Conceptos clínicos canónicos (peso alto)  → "calentura" ≈ "fiebre"
 *   2. Palabras significativas con raíz simple   → coincidencia léxica
 *   3. Trigramas de caracteres (peso bajo)       → tolera errores de tipeo
 * Se normaliza a norma L2 = 1, de modo que coseno = producto punto.
 *
 * Es determinista y suficiente para el MVP; si el equipo adopta un modelo de
 * embeddings semánticos, se agrega aquí como otro proveedor y se re-indexa
 * (ver memory/architecture_decisions.md).
 */
import { env } from '../../../config/env.js';
import { normalize } from '../../../helpers/text.js';
import { extractConcepts } from './concepts.js';

export const EMBEDDING_MODEL = `local-hash-v1-${env.EMBEDDING_DIM}`;

const STOPWORDS = new Set(
  'a al algo algun alguna algunos ante antes aqui asi aun bien cada como con contra cual cuando de del desde donde dos el ella ellas ellos en entre era es esa ese eso esta estaba estan estar este esto estos fue ha hace hay he la las le les lo los mas me mi mis mucho muy nada ni no nos o otra otro para pero poco por porque que quien se sea segun ser si sin sobre son su sus tambien tan te tener tengo tiene tienen todo todos tu tus un una uno unos usted ya yo'.split(
    ' ',
  ),
);

const W_CONCEPT = 5;
const W_WORD = 1;
const W_TRIGRAM = 0.15;
/** Conceptos de contexto (quién / qué servicio), no síntomas: pesan como una palabra. */
export const CONTEXT_CONCEPTS = new Set(['ninos', 'embarazo', 'vacuna', 'nebulizacion']);

/** FNV-1a de 32 bits. */
function hash(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

const stem = (w) => w.replace(/(es|s)$/, '').replace(/(ando|iendo|ado|ido|ada|ida)$/, '');

function addFeature(vec, key, weight) {
  const h = hash(key);
  const idx = h % vec.length;
  const sign = (h >>> 31) & 1 ? -1 : 1;
  vec[idx] += sign * weight;
}

/**
 * Rasgos ponderados de un texto (conceptos clínicos, palabras con raíz y trigramas).
 * Son la base del embedding y de la cobertura usada en el puntaje RAG.
 */
/**
 * Palabras de relleno de una pregunta ("¿qué debo hacer?", "¿cada cuánto voy?"): no aportan tema, así que
 * no cuentan para la cobertura de la consulta. El embedding no las excluye (no cambia los vectores guardados).
 */
export const QUERY_FILLERS = new Set(
  'debo debe debes deberia puedo puede puedes pueden hago hacer hace hacemos quiero quisiera necesito saber estoy estamos voy vas van ir vez veces cual cuales cuanto cuanta cuantos cuantas seguro segura favor gracias hola buenas buenos dias tardes noches ayuda ayudame pregunta duda'.split(
    ' ',
  ),
);

export function extractFeatures(text, { skipWords } = {}) {
  const features = new Map();
  // Se acumula (frecuencia), igual que el embedding original: el radar depende de ello.
  const add = (key, weight) => features.set(key, (features.get(key) ?? 0) + weight);
  const n = normalize(text);
  for (const c of extractConcepts(n)) add(`c:${c}`, CONTEXT_CONCEPTS.has(c) ? W_WORD : W_CONCEPT);
  const words = n.split(' ').filter((w) => w.length > 2 && !STOPWORDS.has(w) && !skipWords?.has(w));
  for (const w of words) {
    const s = stem(w);
    add(`w:${s}`, W_WORD);
    const padded = `_${s}_`;
    for (let i = 0; i < padded.length - 2; i += 1) add(`t:${padded.slice(i, i + 3)}`, W_TRIGRAM);
  }
  return features;
}

/**
 * Cobertura de la consulta: fracción (0..1) del peso de sus rasgos que aparece en el
 * fragmento. 1 = todo lo que la persona preguntó está respaldado por el protocolo.
 */
export function queryCoverage(queryFeatures, docFeatures) {
  let total = 0;
  let hit = 0;
  for (const [key, weight] of queryFeatures) {
    total += weight;
    if (docFeatures.has(key)) hit += weight;
  }
  return total === 0 ? 0 : hit / total;
}

/** Embedding local de un texto. */
export function embedLocal(text, dim = env.EMBEDDING_DIM) {
  const vec = new Array(dim).fill(0);
  for (const [key, weight] of extractFeatures(text)) addFeature(vec, key, weight);
  const norm = Math.sqrt(vec.reduce((acc, v) => acc + v * v, 0));
  return norm === 0 ? vec : vec.map((v) => v / norm);
}

/** Interfaz común de proveedores (async para permitir proveedores remotos). */
export async function embed(text) {
  switch (env.EMBEDDING_PROVIDER) {
    case 'local':
    default:
      return embedLocal(text);
  }
}

/** Similitud del coseno entre dos vectores (no asume normalización). */
export function cosineSimilarity(a, b) {
  if (!a?.length || a.length !== b?.length) return 0;
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < a.length; i += 1) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  if (na === 0 || nb === 0) return 0;
  // Textos idénticos pueden dar 1.0000000000000002 por redondeo: se acota a [-1, 1].
  return Math.min(1, Math.max(-1, dot / (Math.sqrt(na) * Math.sqrt(nb))));
}
