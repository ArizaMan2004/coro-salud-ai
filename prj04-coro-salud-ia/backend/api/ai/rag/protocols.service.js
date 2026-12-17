/**
 * Ingesta y recuperación de protocolos (RAG).
 *  - chunkText: divide por párrafos/oraciones en fragmentos de ~maxChars con solapamiento.
 *  - indexProtocol: crea ProtocolDocument + ProtocolChunk con embeddings.
 *  - retrieve: top-k por similitud del coseno con umbral mínimo (si no hay, no se inventa).
 */
import { ProtocolChunk, ProtocolDocument } from '../protocol.model.js';
import { EMBEDDING_MODEL, QUERY_FILLERS, cosineSimilarity, embed, extractFeatures, queryCoverage } from './embedder.js';
import { detectRedFlags } from '../agents/redFlagAgent.js';
import { env } from '../../../config/env.js';

/** ~600–800 tokens ≈ 2.400–3.200 caracteres en español; usamos fragmentos más cortos para precisión. */
export function chunkText(text, { maxChars = 1200, overlapChars = 200 } = {}) {
  const paragraphs = String(text)
    .replace(/\r/g, '')
    .split(/\n\s*\n/)
    .map((p) => p.replace(/\s+/g, ' ').trim())
    .filter(Boolean);

  const chunks = [];
  let current = '';
  const push = () => {
    if (current.trim()) chunks.push(current.trim());
  };

  for (const p of paragraphs) {
    if ((current + ' ' + p).length <= maxChars) {
      current = current ? `${current}\n${p}` : p;
      continue;
    }
    push();
    if (p.length <= maxChars) {
      const tail = current.slice(-overlapChars);
      current = tail && tail.length < p.length ? `${tail.slice(tail.indexOf(' ') + 1)}\n${p}` : p;
      continue;
    }
    // Párrafo muy largo: cortar por oraciones.
    current = '';
    for (const sentence of p.split(/(?<=[.!?])\s+/)) {
      if ((current + ' ' + sentence).length > maxChars) {
        push();
        current = current.slice(-overlapChars) + ' ' + sentence;
      } else {
        current = current ? `${current} ${sentence}` : sentence;
      }
    }
  }
  push();
  return chunks;
}

export async function indexProtocol({ title, source, category, version, publishedAt, text, isDemo = false, uploadedBy, filePath }) {
  const doc = await ProtocolDocument.create({ title, source, category, version, publishedAt, isDemo, uploadedBy, filePath });
  try {
    const pieces = chunkText(text);
    const chunks = [];
    for (const [i, piece] of pieces.entries()) {
      chunks.push({
        documentId: doc._id,
        chunkIndex: i,
        text: piece,
        embedding: await embed(`${title}. ${piece}`),
        embeddingModel: EMBEDDING_MODEL,
        category,
        containsRedFlags: detectRedFlags(piece).length > 0,
      });
    }
    await ProtocolChunk.insertMany(chunks);
    doc.documentState = 'INDEXADO';
    doc.chunkCount = chunks.length;
    doc.embeddingModel = EMBEDDING_MODEL;
    await doc.save();
    return doc;
  } catch (err) {
    doc.documentState = 'ERROR';
    await doc.save();
    throw err;
  }
}

/** Retira un protocolo (deja de usarse en el RAG, pero se conserva para auditoría). */
export async function retireProtocol(documentId) {
  // Borrado lógico: el documento y sus fragmentos quedan con status=false.
  await ProtocolChunk.updateMany({ documentId }, { status: false });
  return ProtocolDocument.findByIdAndUpdate(documentId, { documentState: 'RETIRADO', status: false }, { returnDocument: 'after' });
}

/**
 * Puntaje RAG híbrido (0..1), calibrado para que 0,75 sea el umbral oficial:
 *   score = 0,6 · cobertura + 0,4 · min(1, coseno / 0,4)
 * - cobertura: fracción del peso de la consulta (conceptos clínicos, palabras, trigramas)
 *   que aparece en el fragmento verificado;
 * - coseno: similitud del embedding local; 0,4 es el nivel de una coincidencia fuerte con
 *   este embedding (medido: consultas pertinentes 0,41–0,47; ajenas < 0,08).
 * Por debajo de RAG_MIN_SCORE (0,75) el orientador responde "Sin datos verificados".
 */
export const SCORE_WEIGHTS = Object.freeze({ coverage: 0.6, cosine: 0.4, cosineReference: 0.4 });

export function ragScore(coverage, cosine) {
  const w = SCORE_WEIGHTS;
  return w.coverage * coverage + w.cosine * Math.min(1, Math.max(0, cosine) / w.cosineReference);
}

/** Rasgos de cada fragmento (el texto de un fragmento no cambia: se cachean por id). */
const featureCache = new Map();
function chunkFeatures(id, text) {
  if (!featureCache.has(id)) {
    if (featureCache.size > 5000) featureCache.clear();
    featureCache.set(id, extractFeatures(text));
  }
  return featureCache.get(id);
}

/**
 * Recupera los fragmentos más relevantes para una consulta.
 * Implementación en Node sobre los vectores guardados en MongoDB (suficiente
 * para cientos de fragmentos; migrable a $vectorSearch en MongoDB Atlas).
 */
export async function retrieve(query, { categories, topK = env.RAG_TOP_K, minScore = env.RAG_MIN_SCORE } = {}) {
  const queryVector = await embed(query);
  const queryFeatures = extractFeatures(query, { skipWords: QUERY_FILLERS });
  const filter = { status: true, embeddingModel: EMBEDDING_MODEL };
  if (categories?.length) filter.category = { $in: categories };
  const chunks = await ProtocolChunk.find(filter).populate('documentId', 'title source version isDemo documentState status').lean();

  return chunks
    .filter((c) => c.documentId && c.documentId.status !== false && c.documentId.documentState === 'INDEXADO')
    .map((c) => ({
      chunkId: String(c._id),
      documentId: String(c.documentId._id),
      title: c.documentId.title,
      source: c.documentId.source,
      version: c.documentId.version,
      isDemo: c.documentId.isDemo,
      category: c.category,
      text: c.text,
      containsRedFlags: c.containsRedFlags,
      similarity: cosineSimilarity(queryVector, c.embedding),
      coverage: queryCoverage(queryFeatures, chunkFeatures(String(c._id), `${c.documentId.title}. ${c.text}`)),
    }))
    .map((c) => ({ ...c, score: Number(ragScore(c.coverage, c.similarity).toFixed(4)) }))
    .filter((c) => c.score >= minScore)
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);
}
