/** Comprobantes QR de entrega de insumos (verificables desde la app móvil). */
process.env.NODE_ENV = 'test';
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';

const { default: WebServer } = await import('../bin/server.js');
const { seed } = await import('../seeders/seed.js');
const { User } = await import('../api/users/user.model.js');
const { Ambulatory } = await import('../api/ambulatories/ambulatory.model.js');
const { Supply, SupplyStock } = await import('../api/ambulatories/supply.model.js');
const { parseDeliveryCode } = await import('../api/deliveries/delivery.model.js');

let server;
let app;
let coordToken;
let otherToken;
let santaAnaId;
let sroId;
let receipt;

before(async () => {
  server = new WebServer({ memoryDb: true });
  await server.listen(0);
  app = server.app;
  await seed();
  santaAnaId = String((await Ambulatory.findOne({ code: 'SAN-ANA' }))._id);
  const otherId = String((await Ambulatory.findOne({ code: 'SAN-ANT' }))._id);
  sroId = String((await Supply.findOne({ code: 'SRO' }))._id);
  const mk = async (email, ambulatoryId) => {
    const u = new User({ fullName: 'Coordinación', email, role: 'coordinador_ambulatorio', ambulatoryId });
    await u.setPassword('ClaveSegura123');
    await u.save();
    return (await request(app).post('/api/auth/login').send({ email, password: 'ClaveSegura123' })).body.data.token;
  };
  coordToken = await mk('coord-ent@test.local', santaAnaId);
  otherToken = await mk('otro-ent@test.local', otherId);
});

after(() => server.close());

test('parseDeliveryCode acepta URL, prefijo y código suelto', () => {
  assert.equal(parseDeliveryCode('https://coro-salud-ia.atd-latam.com/verificar/ABCDEFGHJK23'), 'ABCDEFGHJK23');
  assert.equal(parseDeliveryCode('coro-ent-abcdefghjk23'), 'ABCDEFGHJK23');
  assert.equal(parseDeliveryCode('ABCDEFGHJK23'), 'ABCDEFGHJK23');
  assert.equal(parseDeliveryCode('hola'), null);
});

test('registrar una entrega descuenta el inventario y devuelve el QR', async () => {
  const before = (await SupplyStock.findOne({ ambulatoryId: santaAnaId, supplyId: sroId })).quantity;
  const res = await request(app)
    .post(`/api/deliveries/ambulatory/${santaAnaId}`)
    .set('Authorization', `Bearer ${coordToken}`)
    .send({ supplyId: sroId, quantity: 3 });
  assert.equal(res.status, 201, JSON.stringify(res.body));
  receipt = res.body.data;
  assert.match(receipt.code, /^[A-HJ-NP-Z2-9]{12}$/);
  assert.match(receipt.qrPayload, /\/verificar\/[A-Z0-9]{12}$/);
  const after = (await SupplyStock.findOne({ ambulatoryId: santaAnaId, supplyId: sroId })).quantity;
  assert.equal(after, before - 3);
});

test('verificación pública: válido con la URL del QR, sin datos de la persona', async () => {
  const res = await request(app).get(`/api/deliveries/verify/${encodeURIComponent(receipt.qrPayload)}`);
  assert.equal(res.status, 200);
  assert.equal(res.body.data.valid, true);
  assert.equal(res.body.data.delivery.supply.name, 'Sales de rehidratación oral');
  assert.equal(res.body.data.delivery.quantity, 3);
  assert.equal(res.body.data.delivery.code, undefined, 'la vista pública no repite el código');
});

test('un código inexistente no es válido y un texto cualquiera es rechazado', async () => {
  const fake = await request(app).get('/api/deliveries/verify/ZZZZZZZZZZZZ');
  assert.equal(fake.body.data.valid, false);
  const bad = await request(app).get('/api/deliveries/verify/hola');
  assert.equal(bad.status, 400);
});

test('no se entrega más de lo que hay ni desde otro centro', async () => {
  const tooMuch = await request(app)
    .post(`/api/deliveries/ambulatory/${santaAnaId}`)
    .set('Authorization', `Bearer ${coordToken}`)
    .send({ supplyId: sroId, quantity: 999 });
  assert.equal(tooMuch.status, 409);
  const other = await request(app)
    .post(`/api/deliveries/ambulatory/${santaAnaId}`)
    .set('Authorization', `Bearer ${otherToken}`)
    .send({ supplyId: sroId, quantity: 1 });
  assert.equal(other.status, 403);
});

test('anular un comprobante lo invalida y devuelve la existencia', async () => {
  const before = (await SupplyStock.findOne({ ambulatoryId: santaAnaId, supplyId: sroId })).quantity;
  const res = await request(app)
    .patch(`/api/deliveries/${receipt.id}/void`)
    .set('Authorization', `Bearer ${coordToken}`)
    .send({ reason: 'Entrega registrada por error' });
  assert.equal(res.status, 200);
  const check = await request(app).get(`/api/deliveries/verify/${receipt.code}`);
  assert.equal(check.body.data.valid, false);
  assert.match(check.body.data.message, /ANULADO/);
  const after = (await SupplyStock.findOne({ ambulatoryId: santaAnaId, supplyId: sroId })).quantity;
  assert.equal(after, before + 3);
});

test('el centro ve sus entregas', async () => {
  const res = await request(app).get(`/api/deliveries/ambulatory/${santaAnaId}`).set('Authorization', `Bearer ${coordToken}`);
  assert.equal(res.status, 200);
  assert.ok(res.body.data[0].verifications >= 2);
});
