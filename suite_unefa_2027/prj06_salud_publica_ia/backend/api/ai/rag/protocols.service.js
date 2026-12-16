/**
 * Ingesta y recuperación de protocolos (RAG).
 *  - chunkText: divide por párrafos/oraciones en fragmentos de ~maxChars con solapamiento.
 *  - indexProtocol: crea ProtocolDocument + ProtocolChunk con embeddings.
 *  - retrieve: top-k por similitud del coseno con umbral mínimo (si no hay, no se inventa).
 */
import { ProtocolChunk, ProtocolDocument } from '../protocol.model.js';
import { EMBEDDING_MODEL, cosineSimilarity, embed } from './embedder.js';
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
    doc.status = 'INDEXADO';
    doc.chunkCount = chunks.length;
    doc.embeddingModel = EMBEDDING_MODEL;
    await doc.save();
    return doc;
  } catch (err) {
    doc.status = 'ERROR';
    await doc.save();
    throw err;
  }
}

/** Retira un protocolo (deja de usarse en el RAG, pero se conserva para auditoría). */
export async function retireProtocol(documentId) {
  await ProtocolChunk.updateMany({ documentId }, { isActive: false });
  return ProtocolDocument.findByIdAndUpdate(documentId, { status: 'RETIRADO' }, { returnDocument: 'after' });
}

/**
 * Recupera los fragmentos más relevantes para una consulta.
 * Implementación en Node sobre los vectores guardados en MongoDB (suficiente
 * para cientos de fragmentos; migrable a $vectorSearch en MongoDB Atlas).
 */
export async function retrieve(query, { categories, topK = env.RAG_TOP_K, minSimilarity = env.RAG_MIN_SIMILARITY } = {}) {
  const queryVector = await embed(query);
  const filter = { isActive: true, embeddingModel: EMBEDDING_MODEL };
  if (categories?.length) filter.category = { $in: categories };
  const chunks = await ProtocolChunk.find(filter).populate('documentId', 'title source version isDemo status').lean();

  return chunks
    .filter((c) => c.documentId && c.documentId.status === 'INDEXADO')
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
    }))
    .filter((c) => c.similarity >= minSimilarity)
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, topK);
}
