/**
 * Políticas obligatorias de la cátedra (Semana 7):
 * - todo esquema tiene `status` Boolean (default true) y timestamps;
 * - nombres de colección en plural;
 * - no hay borrado físico en el código;
 * - la retención de datos archiva (status=false) en vez de borrar.
 */
process.env.NODE_ENV = 'test';
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import request from 'supertest';

const { default: WebServer } = await import('../bin/server.js');
const { seed } = await import('../seed/seed.js');
const { CommunityReport } = await import('../api/epidemic-alerts/epidemic.models.js');
const { runRetention } = await import('../cronjobs/retention.cron.js');
const { DB_NAME } = await import('../databases/mongoDb/connection.js');
const { env } = await import('../config/env.js');
const { retrieve } = await import('../api/ai/rag/protocols.service.js');

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let server;

before(async () => {
  server = new WebServer({ memoryDb: true });
  await server.listen(0);
  await seed();
});

after(async () => {
  await server.close();
});

test('identidad oficial: puerto 18504 y base db_prj04_coro_salud', () => {
  assert.equal(DB_NAME, 'db_prj04_coro_salud');
  assert.equal(mongoose.connection.name, 'db_prj04_coro_salud');
  const example = fs.readFileSync(path.join(root, '.env.example'), 'utf8');
  assert.match(example, /^PORT=18504$/m);
  assert.ok(env.AI_MAX_RETRIES <= 2, 'máximo 2 reintentos de IA');
});

test('todos los modelos tienen status Boolean (default true), timestamps y colección en plural', () => {
  const names = mongoose.modelNames();
  assert.ok(names.length >= 12, `se esperaban los 12+ modelos del dominio, hay ${names.length}`);
  for (const name of names) {
    const model = mongoose.model(name);
    const status = model.schema.path('status');
    assert.ok(status, `${name} no tiene status`);
    assert.equal(status.instance, 'Boolean', `${name}.status debe ser Boolean`);
    assert.equal(status.defaultValue, true, `${name}.status debe valer true por defecto`);
    assert.ok(model.schema.path('createdAt') && model.schema.path('updatedAt'), `${name} no tiene timestamps`);
    assert.match(model.collection.collectionName, /s$/, `${name} debe usar una colección en plural`);
  }
});

test('no hay borrado físico en el código del backend', () => {
  const forbidden = /\b(deleteOne|deleteMany|findByIdAndDelete|findOneAndDelete|findByIdAndRemove)\s*\(/;
  const offenders = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (['node_modules', 'public', 'uploads', 'logs', 'tests'].includes(entry.name)) continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.endsWith('.js') && forbidden.test(fs.readFileSync(full, 'utf8'))) offenders.push(path.relative(root, full));
    }
  };
  walk(root);
  assert.deepEqual(offenders, []);
});

test('la retención archiva reportes viejos sin borrarlos y les quita el vector', async () => {
  const old = new Date(Date.now() - 10 * 24 * 3600 * 1000);
  const report = await CommunityReport.create({
    symptomCategory: 'FEBRIL',
    concepts: ['fiebre'],
    embedding: [0.1, 0.2],
    embeddingModel: 'test',
    location: { type: 'Point', coordinates: [-69.67, 11.4] },
    parish: 'SANTA_ANA',
    createdAt: old,
  });
  const result = await runRetention();
  assert.ok(result.reports >= 1);
  const archived = await CommunityReport.findById(report._id).lean();
  assert.ok(archived, 'el reporte sigue existiendo');
  assert.equal(archived.status, false);
  assert.equal(archived.embedding?.length ?? 0, 0);
  assert.equal(archived.concepts?.length ?? 0, 0);
});

test('RAG: umbral 0,75; lo pertinente lo supera y lo ajeno queda fuera', async () => {
  assert.equal(env.RAG_MIN_SCORE, 0.75);
  const good = await retrieve('fiebre alta y dolor detrás de los ojos');
  assert.ok(good.length > 0 && good[0].score >= 0.75, 'una consulta respaldada por protocolo supera 0,75');
  assert.deepEqual(await retrieve('receta de arepas con queso'), []);
  const loose = await retrieve('receta de arepas con queso', { minScore: 0 });
  assert.ok(loose.every((c) => c.score < 0.75));
});

test('RAG: sin fragmentos sobre 0,75 el orientador responde "Sin datos verificados"', async () => {
  const res = await request(server.app).post('/api/ai/dispatch').send({ message: 'tengo la tensión alta y me duele la cabeza' });
  assert.equal(res.status, 200, JSON.stringify(res.body));
  assert.match(res.body.data.message, /Sin datos verificados/);
});

test('IA: costo estimado por llamada según el modelo que respondió', async () => {
  const { estimateCost } = await import('../api/ai/llm/anthropic.js');
  const cost = estimateCost('claude-opus-5-5', { input_tokens: 1000, output_tokens: 500 });
  assert.equal(cost.inputTokens, 1000);
  assert.equal(cost.outputTokens, 500);
  assert.ok(Math.abs(cost.costUsd - 0.014) < 1e-9);
});

test('el arranque falla si falta una variable crítica (JWT_SECRET en producción) o si el puerto es inválido', async () => {
  const { spawnSync } = await import('node:child_process');
  const run = (extra) => {
    // ENV_FILE inexistente: la prueba no debe leer un backend/.env real de la máquina.
    const env = { ...process.env, NODE_ENV: 'production', ENV_FILE: path.join(root, 'tests', 'no-existe.env'), ...extra };
    delete env.JWT_SECRET;
    if (extra.JWT_SECRET) env.JWT_SECRET = extra.JWT_SECRET;
    return spawnSync(process.execPath, ['--input-type=module', '-e', "await import('./config/env.js')"], { cwd: root, env, encoding: 'utf8' });
  };
  const missing = run({});
  assert.equal(missing.status, 1);
  assert.match(missing.stderr, /JWT_SECRET/);
  const badPort = run({ JWT_SECRET: 'x'.repeat(32), PORT: '3000' });
  assert.equal(badPort.status, 1);
  assert.match(badPort.stderr, /PORT/);
  const ok = run({ JWT_SECRET: 'x'.repeat(32) });
  assert.equal(ok.status, 0, ok.stderr);
});
