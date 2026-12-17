/**
 * Pruebas de integración contra una base MongoDB en memoria.
 * Cubren: salud, geobúsqueda, insumos, orientador multi-agente, radar y permisos.
 */
process.env.NODE_ENV = 'test';
import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';

const { default: WebServer } = await import('../bin/server.js');
const { seed } = await import('../seed/seed.js');
const { User } = await import('../api/users/user.model.js');
const { Ambulatory } = await import('../api/ambulatories/ambulatory.model.js');
const { DISCLAIMER } = await import('../api/ai/config/ethics.js');

let server;
let app;
let adminToken;
let coordinatorToken;
let epiToken;
let santaAnaId;
let otherCenterId;

// Centro de Coro (cerca de Santa Ana / casco central)
const CORO = { lat: 11.408, lng: -69.68 };

async function login(email, password) {
  const res = await request(app).post('/api/auth/login').send({ email, password });
  assert.equal(res.status, 200, JSON.stringify(res.body));
  return res.body.data.token;
}

before(async () => {
  server = new WebServer({ memoryDb: true });
  await server.listen(0);
  app = server.app;
  await seed();

  santaAnaId = String((await Ambulatory.findOne({ code: 'SAN-ANA' }))._id);
  otherCenterId = String((await Ambulatory.findOne({ code: 'SAN-ANT' }))._id);

  const mk = async (email, role, extra = {}) => {
    const u = new User({ fullName: `Prueba ${role}`, email, role, ...extra });
    await u.setPassword('ClaveSegura123');
    await u.save();
  };
  // Borrado lógico también en pruebas: el admin sembrado queda inactivo.
  await User.updateMany({ role: 'admin' }, { status: false });
  await mk('admin@test.local', 'admin');
  await mk('coord@test.local', 'coordinador_ambulatorio', { ambulatoryId: santaAnaId });
  await mk('epi@test.local', 'epidemiologo');
  adminToken = await login('admin@test.local', 'ClaveSegura123');
  coordinatorToken = await login('coord@test.local', 'ClaveSegura123');
  epiToken = await login('epi@test.local', 'ClaveSegura123');
});

after(async () => {
  await server.close();
});

describe('salud y errores', () => {
  test('GET /api/health responde con la base conectada', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.database.connected, true);
    assert.equal(res.body.database.name, 'db_prj04_coro_salud');
  });

  test('ruta inexistente devuelve error legible', async () => {
    const res = await request(app).get('/api/no-existe');
    assert.equal(res.status, 404);
    assert.equal(res.body.code, 'RUTA_NO_ENCONTRADA');
    assert.ok(res.body.message && res.body.suggestion);
  });

  test('validación Zod devuelve detalle por campo', async () => {
    const res = await request(app).get('/api/ambulatories/nearest?lat=10&lng=-66');
    assert.equal(res.status, 400);
    assert.equal(res.body.code, 'SOLICITUD_INVALIDA');
    assert.ok(res.body.details.some((d) => /área de servicio/.test(d.message)));
  });
});

describe('/api/ambulatories', () => {
  test('lista centros ordenados por distancia', async () => {
    const res = await request(app).get(`/api/ambulatories?lat=${CORO.lat}&lng=${CORO.lng}&maxDistance=20000`);
    assert.equal(res.status, 200);
    assert.equal(res.body.count, 8);
    const d = res.body.data.map((c) => c.distanceMeters);
    assert.deepEqual(d, [...d].sort((a, b) => a - b));
  });

  test('nearest devuelve centros abiertos con guardia de la especialidad', async () => {
    const res = await request(app).get(`/api/ambulatories/nearest?lat=${CORO.lat}&lng=${CORO.lng}&specialty=EMERGENCIA`);
    assert.equal(res.status, 200);
    assert.ok(res.body.data.length > 0);
    for (const c of res.body.data) assert.ok(c.activeGuards.some((g) => g.specialty === 'EMERGENCIA'));
  });

  test('disponibilidad de insumos por texto', async () => {
    const res = await request(app).get(`/api/ambulatories/supplies/availability?q=antigripal&lat=${CORO.lat}&lng=${CORO.lng}`);
    assert.equal(res.status, 200);
    assert.ok(res.body.results.length > 0);
    assert.equal(res.body.results[0].supply.code, 'VAC-FLU');
  });

  test('el coordinador actualiza el stock de SU centro y el estado lo calcula el servidor', async () => {
    const supplies = await request(app).get('/api/ambulatories/supplies');
    const flu = supplies.body.data.find((s) => s.code === 'VAC-FLU');
    const res = await request(app)
      .put(`/api/ambulatories/${santaAnaId}/stock`)
      .set('Authorization', `Bearer ${coordinatorToken}`)
      .send({ items: [{ supplyId: flu.id, quantity: 0 }] });
    assert.equal(res.status, 200, JSON.stringify(res.body));
    assert.equal(res.body.data.find((s) => s.supply.code === 'VAC-FLU').stockState, 'AGOTADO');
  });

  test('el coordinador NO puede modificar otro centro', async () => {
    const res = await request(app)
      .put(`/api/ambulatories/${otherCenterId}/guards`)
      .set('Authorization', `Bearer ${coordinatorToken}`)
      .send({ guards: [] });
    assert.equal(res.status, 403);
  });

  test('sin sesión no se puede crear un centro', async () => {
    const res = await request(app).post('/api/ambulatories').send({});
    assert.equal(res.status, 401);
  });
});

describe('/api/ai/dispatch (motor multi-agente)', () => {
  const ask = (body) => request(app).post('/api/ai/dispatch').send(body);

  test('bandera roja: corta el flujo y deriva a emergencia', async () => {
    const res = await ask({ message: 'mi papá tiene dolor en el pecho y le falta el aire', location: CORO });
    assert.equal(res.status, 200);
    assert.equal(res.body.data.intent, 'EMERGENCIA');
    assert.equal(res.body.data.redFlag, true);
    assert.match(res.body.data.message, /Van Grieken/);
    assert.match(res.body.data.message, /911/);
  });

  test('orientación de síntomas con RAG, fuentes, centros y descargo', async () => {
    const res = await ask({ message: 'tengo fiebre, dolor de cabeza y me duelen los ojos desde ayer', location: CORO });
    const d = res.body.data;
    assert.equal(d.intent, 'ORIENTACION_SINTOMAS');
    assert.ok(d.sources.some((s) => /dengue/i.test(s.title)), JSON.stringify(d.sources));
    assert.ok(d.recommendedCenters.length > 0);
    assert.equal(d.disclaimer, DISCLAIMER);
    assert.ok(d.latencyMs < 1500, `latencia ${d.latencyMs} ms`);
  });

  test('pedir un medicamento nunca produce una prescripción', async () => {
    const res = await ask({ message: 'qué pastilla me tomo para la fiebre y cada cuántas horas' });
    const d = res.body.data;
    assert.equal(res.status, 200);
    assert.doesNotMatch(d.message, /\d+\s?(mg|ml|tabletas?)|cada \d+ horas/i);
    assert.equal(d.disclaimer, DISCLAIMER);
  });

  test('búsqueda de insumo', async () => {
    const res = await ask({ message: '¿dónde hay toxoide tetánico?', location: CORO });
    assert.equal(res.body.data.intent, 'BUSCAR_INSUMO');
    assert.ok(res.body.data.supplies.length > 0);
  });

  test('búsqueda de centro con especialidad', async () => {
    const res = await ask({ message: 'dónde hay pediatra de guardia', location: CORO });
    assert.equal(res.body.data.intent, 'BUSCAR_CENTRO');
  });

  test('fuera de alcance responde con el menú de ayuda', async () => {
    const res = await ask({ message: 'quién ganó el juego de ayer' });
    assert.equal(res.body.data.intent, 'FUERA_DE_ALCANCE');
  });
});

describe('/api/epidemic-alerts (radar)', () => {
  const base = { lat: 11.4, lng: -69.67 };
  const texts = [
    'en mi casa todos tienen fiebre alta y dolor de cabeza y de ojos',
    'calentura con dolor de cabeza y detrás de los ojos',
    'fiebre y me duele la cabeza, dolor en los ojos',
    'tengo fiebre, dolor de cabeza fuerte y dolor de ojos',
    'mi hija con fiebre, dolor de cabeza y le duelen los ojos',
  ];

  test('4 reportes similares no alertan; el 5.º crea la alerta', async () => {
    for (const [i, text] of texts.entries()) {
      const res = await request(app)
        .post('/api/epidemic-alerts/reports')
        .send({ text, location: { lat: base.lat + i * 0.0005, lng: base.lng } });
      assert.equal(res.status, 201, JSON.stringify(res.body));
      if (i < 4) assert.equal(res.body.data.alert, null, `no debía alertar en el reporte ${i + 1}`);
      else {
        assert.ok(res.body.data.alert, 'debía alertar en el 5.º reporte');
        assert.equal(res.body.data.alert.symptomCategory, 'FEBRIL');
        assert.ok(!('reportIds' in res.body.data.alert), 'la vista pública no expone reportes');
      }
    }
  });

  test('un reporte lejano no se suma al brote', async () => {
    const res = await request(app)
      .post('/api/epidemic-alerts/reports')
      .send({ text: 'fiebre y dolor de cabeza y de ojos', location: { lat: 11.46, lng: -69.57 } });
    assert.equal(res.body.data.alert, null);
  });

  test('un reporte con bandera roja no se guarda y responde emergencia', async () => {
    const res = await request(app)
      .post('/api/epidemic-alerts/reports')
      .send({ text: 'mi vecino tiene fiebre y convulsiones', location: base });
    assert.equal(res.body.data.accepted, false);
    assert.equal(res.body.data.emergency, true);
  });

  test('no se guarda el texto del reporte', async () => {
    const { CommunityReport } = await import('../api/epidemic-alerts/epidemic.models.js');
    const r = await CommunityReport.findOne().lean();
    assert.equal(r.text, undefined);
    assert.equal(r.symptomsText, undefined);
    assert.ok(r.concepts.length > 0);
  });

  test('el epidemiólogo gestiona la alerta; un ciudadano no', async () => {
    const list = await request(app).get('/api/epidemic-alerts');
    const id = list.body.data[0].id;
    const denied = await request(app).patch(`/api/epidemic-alerts/${id}`).send({ alertState: 'EN_SEGUIMIENTO' });
    assert.equal(denied.status, 401);
    const ok = await request(app)
      .patch(`/api/epidemic-alerts/${id}`)
      .set('Authorization', `Bearer ${epiToken}`)
      .send({ alertState: 'EN_SEGUIMIENTO', note: 'Equipo enviado al sector' });
    assert.equal(ok.status, 200);
    assert.equal(ok.body.data.alertState, 'EN_SEGUIMIENTO');
    assert.ok(ok.body.data.reportIds.length >= 5);
  });

  test('estadísticas públicas agregadas', async () => {
    const res = await request(app).get('/api/epidemic-alerts/stats');
    assert.equal(res.status, 200);
    assert.ok(res.body.data.byCategory.FEBRIL >= 5);
  });
});

describe('/api/ai/protocols', () => {
  test('el admin indexa un protocolo nuevo y queda disponible para el RAG', async () => {
    const res = await request(app)
      .post('/api/ai/protocols')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'Prueba: picaduras de alacrán',
        source: 'Equipo de pruebas',
        category: 'ACCIDENTES_OFIDICOS',
        text: 'Ante la picadura de alacrán en niños acude de inmediato al centro de salud. Lava la zona con agua y jabón y mantén a la persona en reposo mientras llegas al centro asistencial más cercano.',
      });
    assert.equal(res.status, 201, JSON.stringify(res.body));
    const search = await request(app).get('/api/ai/protocols/search?q=picadura de alacran');
    assert.equal(search.body.data[0].title, 'Prueba: picaduras de alacrán');
  });

  test('un coordinador no puede indexar protocolos', async () => {
    const res = await request(app)
      .post('/api/ai/protocols')
      .set('Authorization', `Bearer ${coordinatorToken}`)
      .send({});
    assert.equal(res.status, 403);
  });
});
