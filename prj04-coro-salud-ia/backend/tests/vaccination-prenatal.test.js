/** Orientación sobre vacunación y control prenatal (protocolos RAG, enrutamiento y señales de alarma). */
process.env.NODE_ENV = 'test';
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';

const { default: WebServer } = await import('../bin/server.js');
const { seed } = await import('../seed/seed.js');
const { ProtocolDocument } = await import('../api/ai/protocol.model.js');
const { indexProtocol } = await import('../api/ai/rag/protocols.service.js');

let server;
const ask = async (message) => {
  const res = await request(server.app).post('/api/ai/dispatch').send({ message });
  assert.equal(res.status, 200, JSON.stringify(res.body));
  return res.body.data;
};

before(async () => {
  server = new WebServer({ memoryDb: true });
  await server.listen(0);
  await seed();
});

after(async () => {
  await server.close();
});

test('preguntas sobre vacunación se responden con los protocolos de vacunación', async () => {
  const cases = {
    'cuándo debo vacunar a mi bebé': 'Vacunación según el esquema nacional',
    'qué vacunas le tocan a mi hijo de 4 meses': 'Vacunación según el esquema nacional',
    'mi hijo perdió la tarjeta de vacunas, qué hago': 'Vacunas atrasadas, tarjeta perdida y cuándo posponer una vacuna',
    'se le pasó la fecha de la vacuna a mi niña': 'Vacunas atrasadas, tarjeta perdida y cuándo posponer una vacuna',
    'es seguro vacunar a mi bebé si tiene gripe': 'Vacunas atrasadas, tarjeta perdida y cuándo posponer una vacuna',
    'qué hago si mi bebé tiene fiebre después de la vacuna': 'Reacciones después de vacunar: qué es normal y cuándo consultar',
  };
  for (const [q, title] of Object.entries(cases)) {
    const r = await ask(q);
    assert.equal(r.intent, 'ORIENTACION_SINTOMAS', q);
    assert.doesNotMatch(r.message, /Sin datos verificados/, q);
    assert.ok(r.sources.some((s) => s.title === title), `${q} → esperaba la fuente "${title}"`);
  }
});

test('preguntas sobre el embarazo se responden con los protocolos prenatales', async () => {
  const cases = {
    'estoy embarazada, cada cuánto voy a control': 'Control prenatal y señales de alarma en el embarazo',
    'tengo 2 meses de embarazo, cuándo empiezo el control prenatal': 'Control prenatal y señales de alarma en el embarazo',
    'qué exámenes me hacen en el control prenatal': 'Control prenatal y señales de alarma en el embarazo',
    'qué debo comer en el embarazo': 'Alimentación y cuidados durante el embarazo',
    'estoy embarazada y se me hinchan los pies': 'Alimentación y cuidados durante el embarazo',
  };
  for (const [q, title] of Object.entries(cases)) {
    const r = await ask(q);
    assert.equal(r.intent, 'ORIENTACION_SINTOMAS', q);
    assert.doesNotMatch(r.message, /Sin datos verificados/, q);
    assert.ok(r.sources.some((s) => s.title === title), `${q} → esperaba la fuente "${title}"`);
  }
  // La hinchazón de los pies es frecuente, pero la respuesta siempre incluye cuándo ir a la emergencia.
  assert.match((await ask('estoy embarazada y se me hinchan los pies')).message, /cara o las manos.*emergencia/);
});

test('"dónde" o "hay" siguen buscando centro o insumo', async () => {
  assert.equal((await ask('dónde hacen control prenatal')).intent, 'BUSCAR_CENTRO');
  assert.equal((await ask('dónde hay vacuna antigripal')).intent, 'BUSCAR_INSUMO');
});

test('signos de preeclampsia son una emergencia antes del RAG', async () => {
  const r = await ask('se me hinchó la cara y me duele la cabeza, estoy embarazada');
  assert.equal(r.intent, 'EMERGENCIA');
  assert.ok(r.redFlags.some((f) => f.id === 'SIGNOS_PREECLAMPSIA'));
});

test('el seed reemplaza un protocolo cuando cambia su versión (borrado lógico)', async () => {
  const title = 'Vacunación según el esquema nacional';
  await ProtocolDocument.updateMany({ title }, { status: false, documentState: 'RETIRADO' });
  await indexProtocol({ title, source: 'prueba', category: 'VACUNACION', version: 'demo-2026.1', text: 'Texto viejo de vacunación.' });
  await seed();
  const active = await ProtocolDocument.find({ title, status: true }).lean();
  assert.equal(active.length, 1);
  assert.equal(active[0].version, 'demo-2026.2');
  assert.ok(await ProtocolDocument.exists({ title, version: 'demo-2026.1', status: false, documentState: 'RETIRADO' }));
});
