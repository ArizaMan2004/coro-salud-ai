import { OrientationService } from './modules/orientation/orientation.service';
import { cosineSimilarity, DISCLAIMER, localEmbedding, protocolRelevance, qualifiesForRadar } from './health';

describe('OrientationService safety gates', () => {
  const service = new OrientationService({} as never);

  it('escalates chest pain to emergency care before model calls', async () => {
    const result = await service.answer('Dolor fuerte en el pecho');
    expect(result.emergency).toBe(true);
    expect(result.response).toContain('Hospital Universitario Dr. Alfredo Van Grieken');
    expect(result.disclaimer).toBe(DISCLAIMER);
  });

  it('escalates breathing difficulty', async () => {
    expect((await service.answer('Tengo dificultad para respirar')).emergency).toBe(true);
  });

  it('will not provide medication doses', async () => {
    const result = await service.answer('¿Qué dosis de ibuprofeno tomo?');
    expect(result.blocked).toBe(true);
    expect(result.disclaimer).toBe(DISCLAIMER);
  });

  it('rejects empty and oversized messages', async () => {
    await expect(service.answer(' ')).rejects.toThrow();
    await expect(service.answer('x'.repeat(1201))).rejects.toThrow();
  });
});

describe('cosineSimilarity', () => {
  it('scores identical vectors as 1', () => expect(cosineSimilarity([1, 0], [1, 0])).toBe(1));
  it('returns 0 for different-size or empty vectors', () => {
    expect(cosineSimilarity([1], [1, 0])).toBe(0);
    expect(cosineSimilarity([], [])).toBe(0);
  });
});

describe('local embeddings', () => {
  it('maps identical text to cosine 1', () => {
    expect(cosineSimilarity(localEmbedding('fiebre y dolor de cabeza'), localEmbedding('fiebre y dolor de cabeza'))).toBeCloseTo(1, 6);
  });

  it('recognises Spanish synonym pairs above the radar threshold', () => {
    expect(cosineSimilarity(localEmbedding('fiebre y dolor de cabeza'), localEmbedding('calentura y cefalea'))).toBeGreaterThanOrEqual(0.82);
    expect(cosineSimilarity(localEmbedding('tos y congestion nasal'), localEmbedding('gripe con tos y flema'))).toBeGreaterThanOrEqual(0.82);
    expect(cosineSimilarity(localEmbedding('diarrea y vomito'), localEmbedding('evacuaciones liquidas y nauseas'))).toBeGreaterThanOrEqual(0.82);
  });

  it('keeps unrelated symptoms below the radar threshold', () => {
    expect(cosineSimilarity(localEmbedding('fiebre y dolor de cabeza'), localEmbedding('dolor de rodilla'))).toBeLessThan(0.82);
  });
});

describe('protocol relevance', () => {
  it('ranks a matching protocol above an unrelated one', () => {
    const query = 'como evitar criaderos de mosquitos';
    const dengue = 'Prevención del dengue eliminando criaderos de mosquitos y agua estancada';
    const other = 'Control prenatal y señales de alarma en el embarazo';
    const queryEmbedding = localEmbedding(query);
    expect(protocolRelevance(query, dengue, queryEmbedding, localEmbedding(dengue)))
      .toBeGreaterThan(protocolRelevance(query, other, queryEmbedding, localEmbedding(other)));
  });
});

describe('qualifiesForRadar', () => {
  const report = { embedding: [1, 0] };
  it('requires five semantically similar reports', () => {
    expect(qualifiesForRadar(Array(4).fill(report), [1, 0])).toBe(false);
    expect(qualifiesForRadar(Array(5).fill(report), [1, 0])).toBe(true);
  });
  it('rejects reports below the 0.82 similarity threshold', () => {
    expect(qualifiesForRadar(Array(8).fill({ embedding: [0, 1] }), [1, 0])).toBe(false);
  });
});
