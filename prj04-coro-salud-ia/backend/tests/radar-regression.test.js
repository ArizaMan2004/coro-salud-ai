/** Regresiones del radar epidemiológico. */
process.env.NODE_ENV = 'test';
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';

const { connectDatabase, disconnectDatabase } = await import('../databases/mongoDb/connection.js');
const { seed } = await import('../seed/seed.js');
const { submitReport } = await import('../api/epidemic-alerts/radar.service.js');
const { cosineSimilarity, embedLocal } = await import('../api/ai/rag/embedder.js');

before(async () => {
  await connectDatabase({ memory: true });
  await seed();
});

after(async () => {
  await disconnectDatabase();
});

test('la similitud del coseno nunca supera 1 (textos idénticos)', () => {
  const v = embedLocal('En mi calle varios vecinos tienen fiebre alta, dolor de cabeza y dolor detrás de los ojos');
  const s = cosineSimilarity(v, v);
  assert.ok(s <= 1 && s >= 0.999999);
});

test('cinco reportes con el mismo texto generan la alerta (antes fallaba por avgSimilarity > 1)', async () => {
  let last;
  for (let i = 0; i < 5; i += 1) {
    last = await submitReport({
      text: 'En mi calle varios vecinos tienen fiebre alta, dolor de cabeza y dolor detrás de los ojos',
      lat: 11.4105 + i * 0.0002,
      lng: -69.6731,
      ageRange: '15-29',
      affectedCount: 2,
      source: 'WEB',
    });
  }
  assert.ok(last.alert, 'el quinto reporte crea la alerta');
  assert.ok(last.alert.avgSimilarity <= 1);
});
