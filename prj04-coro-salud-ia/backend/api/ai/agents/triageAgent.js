/**
 * TriageOrientationAgent — orienta con base en protocolos recuperados por RAG.
 * Versión local: selección extractiva de oraciones de los fragmentos más
 * relevantes (no genera texto nuevo, así no puede "inventar").
 * Nunca diagnostica ni nombra fármacos: la aduana Zod de salida lo verifica.
 */
import { normalize } from '../../../helpers/text.js';
import { extractConcepts } from '../rag/concepts.js';
import { retrieve } from '../rag/protocols.service.js';
import { CONTEXT_CONCEPTS } from '../rag/embedder.js';

/** Un concepto de contexto (niños, embarazo, vacuna) orienta, pero el síntoma o tema concreto pesa más. */
const conceptWeight = (c) => (CONTEXT_CONCEPTS.has(c) ? 1 : 3);

/** Respuesta obligatoria cuando ningún fragmento alcanza el umbral RAG (0,75). */
export const NO_INFO =
  'Sin datos verificados: los protocolos cargados no respaldan una orientación para lo que describes. ' +
  'Te recomendamos que un profesional te evalúe: acude al ambulatorio o CDI más cercano.';

export async function retrieveForTriage(message, route) {
  let chunks = await retrieve(message, { categories: route.protocolCategories });
  // Si el prefiltro por categoría no encontró nada, se busca en todos los protocolos.
  if (chunks.length === 0 && route.protocolCategories.length) chunks = await retrieve(message);
  return chunks;
}

/** Elige las oraciones de los fragmentos que más coinciden con la consulta. */
export function composeLocal(message, chunks, { maxSentences = 4 } = {}) {
  if (chunks.length === 0) return NO_INFO;
  const qn = normalize(message);
  const qConcepts = new Set(extractConcepts(qn));
  const qWords = new Set(qn.split(' ').filter((w) => w.length > 3));

  const scored = [];
  chunks.forEach((chunk, ci) => {
    chunk.text
      .split(/(?<=[.!?])\s+|\n+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 25)
      .forEach((sentence, si) => {
        const sn = normalize(sentence);
        const conceptHits = extractConcepts(sn)
          .filter((c) => qConcepts.has(c))
          .reduce((acc, c) => acc + conceptWeight(c), 0);
        const wordHits = sn.split(' ').filter((w) => qWords.has(w)).length;
        // Las primeras oraciones de cada fragmento suelen ser la idea principal.
        const score = conceptHits + wordHits + chunk.score * 4 - si * 0.15 - ci * 0.5;
        scored.push({ sentence, score, ci, si });
      });
  });

  // Solo oraciones cercanas a la mejor: evita rellenar la respuesta con texto poco pertinente.
  const best = Math.max(...scored.map((s) => s.score));
  const picked = scored
    .sort((a, b) => b.score - a.score)
    .filter((s) => s.score >= best * 0.6)
    .slice(0, maxSentences)
    .sort((a, b) => a.ci - b.ci || a.si - b.si)
    .map((s) => s.sentence);

  const titles = [...new Set(chunks.slice(0, 2).map((c) => c.title))].join(' y ');
  return `Según los protocolos de atención primaria (${titles}): ${picked.join(' ')}`;
}

/** Texto corto con los centros recomendados. */
export function centersText(centers) {
  if (!centers.length) return '';
  return centers
    .map((c) => {
      const dist = c.distanceMeters !== undefined ? ` a ${(c.distanceMeters / 1000).toFixed(1)} km` : '';
      const guard = c.activeGuards?.length ? ` — guardia activa: ${c.activeGuards.map((g) => g.specialty.toLowerCase().replace(/_/g, ' ')).join(', ')}` : '';
      return `• ${c.name}${dist}${guard}`;
    })
    .join('\n');
}
