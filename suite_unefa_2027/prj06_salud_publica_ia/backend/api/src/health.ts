import { createEmbedding, localEmbedding, normalizeText } from './connectors/ai/ai-gateway.connector';

export { createEmbedding, localEmbedding };

export const REFERRAL_HOSPITAL = 'Hospital Universitario Dr. Alfredo Van Grieken';

/**
 * Read lazily: dotenv/ConfigModule load the environment after this module is
 * imported, so a top-level const would freeze the default value forever.
 */
export function emergencyContacts(): string {
  return process.env.LOCAL_EMERGENCY_CONTACTS?.trim() || '911 y 171';
}

/**
 * Red flags are evaluated before any model, protocol retrieval or database write.
 * They are intentionally conservative: a false positive only sends someone to care.
 */
export const RED_FLAGS: RegExp[] = [
  /dolor.{0,40}(?:pecho|tor[aá]cico|coraz[oó]n)/i,
  /(?:presi[oó]n|opresi[oó]n|peso).{0,30}pecho/i,
  /dificultad.{0,35}(?:respiratoria|respirar|respiraci[oó]n)/i,
  /(?:falta|no tiene|sin).{0,20}aire/i,
  /no puede respirar/i,
  /(?:labios|dedos|cara).{0,20}(?:morad|azul)/i,
  /p[eé]rdida.{0,30}conciencia/i,
  /desmay(?:o|ado|arse)/i,
  /convulsi[oó]n(?:es)?/i,
  /sangrado.{0,30}(?:abundante|intenso|no para)/i,
  /v[oó]mito.{0,30}sangre/i,
  /sangre.{0,30}(?:v[oó]mito|heces|orina)/i,
  /cara.{0,30}ca[ií]da/i,
  /debilidad.{0,40}(?:brazo|pierna|lado)/i,
  /habla.{0,30}(?:extra[nñ]a|dificultad|arrastrada|trabada)/i,
  /(?:fiebre|calentura).{0,50}(?:rigidez.{0,20}cuello|manchas)/i,
  /rigidez.{0,30}cuello/i,
  /deshidrataci[oó]n.{0,30}(?:grave|severa)/i,
  /no puede.{0,30}(?:beber|retener l[ií]quidos|orinar)/i,
  /(?:dolor|sangrado).{0,40}embarazo/i,
  /embarazo.{0,40}(?:sangrado|dolor intenso)/i,
  /(?:quemadura|trauma|golpe).{0,30}(?:grave|severo|en la cabeza)/i,
  /mordedura.{0,30}(?:serpiente|culebra|v[ií]bora)/i,
  /(?:quiero|voy a|pensando en).{0,25}(?:matarme|suicidarme|quitarme la vida)/i,
  /pensamientos.{0,25}suicid/i,
];

export const DISCLAIMER = 'Orientación general de salud pública: no constituye diagnóstico ni reemplaza la valoración de un profesional sanitario. No prescribe medicamentos ni dosis. Acude a un centro asistencial para recibir atención individual.';

export function emergencyResponse(): string {
  return `Los signos que describes pueden requerir atención inmediata. Acude ahora al ${REFERRAL_HOSPITAL} o contacta los servicios de emergencia locales (${emergencyContacts()}). No esperes una respuesta en línea ni te automediques.`;
}

export function cosineSimilarity(a: number[], b: number[]): number {
  if (!a.length || a.length !== b.length) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let index = 0; index < a.length; index++) {
    dot += a[index] * b[index];
    normA += a[index] ** 2;
    normB += b[index] ** 2;
  }
  return normA && normB ? dot / (Math.sqrt(normA) * Math.sqrt(normB)) : 0;
}

export function qualifiesForRadar(reports: Array<{ embedding: number[] }>, queryEmbedding: number[]): boolean {
  return reports.filter(report => cosineSimilarity(queryEmbedding, report.embedding) >= 0.82).length >= 5;
}

const LEXICAL_STOPWORDS = new Set([
  'para', 'como', 'sobre', 'entre', 'desde', 'hasta', 'cuando', 'donde', 'porque', 'tambien', 'puede', 'debe',
  'hacer', 'tiene', 'tienen', 'sido', 'esta', 'este', 'esto', 'estos', 'estas', 'unos', 'unas', 'ser', 'son',
]);

function tokensFor(text: string): Set<string> {
  return new Set(normalizeText(text).split(' ').filter(token => token.length > 2 && !LEXICAL_STOPWORDS.has(token)));
}

/** Asymmetric overlap that rewards a short query whose terms appear in a long protocol. */
export function lexicalSimilarity(query: string, document: string): number {
  const queryTokens = tokensFor(query);
  const documentTokens = tokensFor(document);
  if (!queryTokens.size || !documentTokens.size) return 0;
  let intersection = 0;
  for (const token of queryTokens) if (documentTokens.has(token)) intersection++;
  const containment = intersection / queryTokens.size;
  const jaccard = intersection / (queryTokens.size + documentTokens.size - intersection);
  return Math.max(containment, jaccard);
}

/** Hybrid score for local protocol retrieval when Atlas Vector Search is unavailable. */
export function protocolRelevance(query: string, document: string, queryEmbedding: number[], documentEmbedding: number[]): number {
  const cosine = cosineSimilarity(queryEmbedding, documentEmbedding);
  const lexical = lexicalSimilarity(query, document);
  return Math.max(cosine, 0.55 * lexical + 0.45 * cosine);
}
