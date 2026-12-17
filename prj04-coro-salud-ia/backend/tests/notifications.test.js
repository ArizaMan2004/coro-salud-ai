/**
 * Conector de avisos: jornadas, comités, alertas automáticas y entrega real a un
 * webhook local con firma HMAC. Este archivo corre en modo de entrega "real".
 */
process.env.NODE_ENV = 'test';
process.env.NOTIFY_DELIVERY = 'real';
process.env.WEBHOOK_SECRET = 'secreto-de-prueba-webhook-123';
delete process.env.TELEGRAM_BOT_TOKEN;

import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import crypto from 'node:crypto';
import request from 'supertest';

const { default: WebServer } = await import('../bin/server.js');
const { seed } = await import('../seed/seed.js');
const { User } = await import('../api/users/user.model.js');
const { Committee } = await import('../api/committees/committee.model.js');
const { Notification } = await import('../api/notifications/notification.model.js');
const { submitReport } = await import('../api/epidemic-alerts/radar.service.js');

let server;
let app;
let epiToken;
let adminToken;
let coordToken;
let hookUrl;
const received = [];
let hookServer;

before(async () => {
  // Receptor de webhooks local que verifica la firma.
  hookServer = http.createServer((req, res) => {
    let body = '';
    req.on('data', (c) => (body += c));
    req.on('end', () => {
      const expected = `sha256=${crypto.createHmac('sha256', process.env.WEBHOOK_SECRET).update(body).digest('hex')}`;
      received.push({ signatureOk: req.headers['x-coro-signature'] === expected, payload: JSON.parse(body) });
      res.writeHead(200).end('ok');
    });
  });
  await new Promise((r) => hookServer.listen(0, r));
  hookUrl = `http://127.0.0.1:${hookServer.address().port}/avisos`;

  server = new WebServer({ memoryDb: true });
  await server.listen(0);
  app = server.app;
  await seed();

  const mk = async (email, role, extra = {}) => {
    const u = new User({ fullName: `Prueba ${role}`, email, role, ...extra });
    await u.setPassword('ClaveSegura123');
    await u.save();
    const res = await request(app).post('/api/auth/login').send({ email, password: 'ClaveSegura123' });
    return res.body.data.token;
  };
  const { Ambulatory } = await import('../api/ambulatories/ambulatory.model.js');
  const santaAna = await Ambulatory.findOne({ code: 'SAN-ANA' });
  adminToken = await mk('admin2@test.local', 'admin');
  epiToken = await mk('epi2@test.local', 'epidemiologo');
  coordToken = await mk('coord2@test.local', 'coordinador_ambulatorio', { ambulatoryId: String(santaAna._id) });
});

after(async () => {
  await server.close();
  await new Promise((r) => hookServer.close(r));
});

describe('comités', () => {
  test('el admin registra un comité con webhook y Telegram', async () => {
    const res = await request(app)
      .post('/api/committees')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Comité Santa Ana (pruebas)',
        parishes: ['SANTA_ANA'],
        contacts: [
          { channel: 'WEBHOOK', target: hookUrl, label: 'Grupo comunal' },
          { channel: 'TELEGRAM', target: '-1001234567890' },
        ],
      });
    assert.equal(res.status, 201, JSON.stringify(res.body));
    assert.equal(res.body.data.contacts[0].target, hookUrl);
  });

  test('epidemiología ve los contactos enmascarados', async () => {
    const res = await request(app).get('/api/committees').set('Authorization', `Bearer ${epiToken}`);
    const c = res.body.data.find((x) => x.name === 'Comité Santa Ana (pruebas)');
    assert.match(c.contacts[0].target, /…$/);
    assert.match(c.contacts[1].target, /^\*\*\*/);
  });

  test('rechaza un correo inválido y un coordinador no puede crear comités', async () => {
    const bad = await request(app)
      .post('/api/committees')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'X comité', parishes: ['SANTA_ANA'], contacts: [{ channel: 'EMAIL', target: 'no-es-correo' }] });
    assert.equal(bad.status, 400);
    const denied = await request(app).post('/api/committees').set('Authorization', `Bearer ${coordToken}`).send({});
    assert.equal(denied.status, 403);
  });
});

describe('jornadas', () => {
  const start = new Date(Date.now() + 2 * 86400000);
  const end = new Date(start.getTime() + 4 * 3600000);

  test('programar una jornada avisa a los comités: webhook entregado y firmado, Telegram sin token falla legible', async () => {
    received.length = 0;
    const res = await request(app)
      .post('/api/campaigns')
      .set('Authorization', `Bearer ${epiToken}`)
      .send({ type: 'VACUNACION', title: 'Vacunación casa por casa', parishes: ['SANTA_ANA'], startsAt: start, endsAt: end, place: 'Plaza Falcón' });
    assert.equal(res.status, 201, JSON.stringify(res.body));
    const n = res.body.data.notifications;
    assert.equal(n.sent, 1, JSON.stringify(n));
    assert.equal(n.failed, 1);
    assert.ok(n.simulated >= 1, 'el comité demo (REGISTRO) queda simulado');
    assert.equal(received.length, 1);
    assert.equal(received[0].signatureOk, true);
    assert.equal(received[0].payload.kind, 'JORNADA');
    const failed = await Notification.findOne({ channel: 'TELEGRAM' }).lean();
    assert.equal(failed.notificationState, 'FALLIDO');
    assert.match(failed.lastError, /TELEGRAM_BOT_TOKEN/);
  });

  test('reenviar la misma jornada no duplica avisos', async () => {
    const list = await request(app).get('/api/campaigns');
    const campaign = list.body.data.find((c) => c.title === 'Vacunación casa por casa');
    const before = await Notification.countDocuments();
    const res = await request(app).post(`/api/campaigns/${campaign.id}/notify`).set('Authorization', `Bearer ${epiToken}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.data.notifications.notifications, 0);
    assert.equal(await Notification.countDocuments(), before);
  });

  test('cancelar una jornada avisa la suspensión', async () => {
    received.length = 0;
    const list = await request(app).get('/api/campaigns');
    const campaign = list.body.data.find((c) => c.title === 'Vacunación casa por casa');
    const res = await request(app).patch(`/api/campaigns/${campaign.id}`).set('Authorization', `Bearer ${epiToken}`).send({ campaignState: 'CANCELADA' });
    assert.equal(res.status, 200);
    assert.equal(received.length, 1);
    assert.match(received[0].payload.title, /Suspendida/);
  });

  test('la descripción de una jornada no puede recetar', async () => {
    const res = await request(app)
      .post('/api/campaigns')
      .set('Authorization', `Bearer ${epiToken}`)
      .send({ type: 'OTRA', title: 'Jornada de salud general', description: 'Tome 500 mg de paracetamol cada 8 horas', parishes: ['SANTA_ANA'], startsAt: start, endsAt: end, place: 'Escuela' });
    assert.equal(res.status, 400);
  });

  test('un coordinador solo programa jornadas en su centro', async () => {
    const res = await request(app)
      .post('/api/campaigns')
      .set('Authorization', `Bearer ${coordToken}`)
      .send({ type: 'VACUNACION', title: 'Jornada en otro sitio', parishes: ['SANTA_ANA'], startsAt: start, endsAt: end, place: 'Otra parte' });
    assert.equal(res.status, 403);
  });

  test('las jornadas son públicas', async () => {
    const res = await request(app).get('/api/campaigns?parish=LA_VELA_DE_CORO');
    assert.equal(res.status, 200);
    assert.ok(res.body.data.some((c) => c.type === 'CONTROL_PRENATAL'));
  });
});

describe('alertas automáticas y avisos manuales', () => {
  test('una alerta del radar avisa sola a los comités de la parroquia, sin textos de ciudadanos', async () => {
    received.length = 0;
    const text = 'varios vecinos con fiebre, dolor de cabeza y dolor de ojos';
    for (let i = 0; i < 5; i += 1) {
      await submitReport({ text: `${text} ${i}`, lat: 11.409 + i * 0.0004, lng: -69.676, ageRange: 'NO_INDICA', affectedCount: 1, source: 'WEB' }, { awaitNotifications: true });
    }
    const alertHook = received.find((r) => r.payload.kind === 'ALERTA');
    assert.ok(alertHook, 'el webhook debió recibir la alerta');
    assert.equal(alertHook.signatureOk, true);
    assert.ok(!alertHook.payload.message.includes('varios vecinos'), 'no debe incluir el texto del ciudadano');
    assert.match(alertHook.payload.message, /5 reportes/);
  });

  test('aviso manual: pasa la aduana ética y se rechaza si receta', async () => {
    const okRes = await request(app)
      .post('/api/notifications/broadcast')
      .set('Authorization', `Bearer ${epiToken}`)
      .send({ parishes: ['SANTA_ANA'], title: 'Agua segura en el sector', message: 'Por el corte de agua, hiervan el agua de consumo y acudan al ambulatorio ante diarrea.' });
    assert.equal(okRes.status, 201, JSON.stringify(okRes.body));
    assert.ok(okRes.body.data.notifications >= 2);
    const bad = await request(app)
      .post('/api/notifications/broadcast')
      .set('Authorization', `Bearer ${epiToken}`)
      .send({ parishes: ['SANTA_ANA'], title: 'Diarrea en niños', message: 'Denles 2 tabletas de loperamida cada 8 horas.' });
    assert.equal(bad.status, 400);
  });

  test('bandeja de avisos y reintento de fallidos', async () => {
    const res = await request(app).get('/api/notifications?notificationState=FALLIDO').set('Authorization', `Bearer ${epiToken}`);
    assert.equal(res.body.delivery, 'real');
    assert.ok(res.body.data.length > 0);
    const retry = await request(app).post(`/api/notifications/${res.body.data[0].id}/retry`).set('Authorization', `Bearer ${epiToken}`);
    assert.equal(retry.status, 200);
    assert.equal(retry.body.data.notificationState, 'FALLIDO');
    assert.equal(retry.body.data.attempts, 2);
    const denied = await request(app).get('/api/notifications').set('Authorization', `Bearer ${coordToken}`);
    assert.equal(denied.status, 403);
  });

  test('los comités inactivos no reciben avisos', async () => {
    await Committee.updateMany({ parishes: 'SAN_ANTONIO' }, { status: false });
    const res = await request(app)
      .post('/api/notifications/broadcast')
      .set('Authorization', `Bearer ${epiToken}`)
      .send({ parishes: ['SAN_ANTONIO'], title: 'Aviso de prueba', message: 'Mensaje preventivo de prueba para el sector.' });
    assert.equal(res.body.data.committees, 0);
  });
});
