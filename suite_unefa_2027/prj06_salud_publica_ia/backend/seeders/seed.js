/**
 * Seeder idempotente: centros, guardias de los próximos días, catálogo e inventario,
 * protocolos RAG de demostración y el usuario administrador inicial.
 *
 *   npm run seed            → usa MONGO_URI del .env
 *   npm run dev:memory      → el servidor lo ejecuta solo sobre la base en memoria
 */
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { env } from '../config/env.js';
import { Ambulatory } from '../api/ambulatories/ambulatory.model.js';
import { Supply, SupplyStock } from '../api/ambulatories/supply.model.js';
import { ProtocolDocument } from '../api/ai/protocol.model.js';
import { indexProtocol } from '../api/ai/rag/protocols.service.js';
import { User } from '../api/users/user.model.js';
import { AMBULATORIES, SUPPLIES } from './data/ambulatories.js';
import { PROTOCOLS } from './data/protocols.js';
import { Committee } from '../api/committees/committee.model.js';
import { Campaign } from '../api/campaigns/campaign.model.js';
import { CAMPAIGNS, COMMITTEES } from './data/committees.js';

const VET_OFFSET_MS = 4 * 3600 * 1000; // Venezuela UTC-4

/** Convierte "día local + HH:mm" (hora de Venezuela) a Date UTC. */
function localDate(baseUtcMidnightLocal, hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  return new Date(baseUtcMidnightLocal.getTime() + (h * 60 + m) * 60000 + VET_OFFSET_MS);
}

/** Genera guardias diarias desde ayer hasta dentro de `days` días según el horario. */
export function buildGuards(schedule, { days = 7, now = new Date() } = {}) {
  if (!schedule) return [];
  const localNow = new Date(now.getTime() - VET_OFFSET_MS);
  const todayLocal = new Date(Date.UTC(localNow.getUTCFullYear(), localNow.getUTCMonth(), localNow.getUTCDate()));
  const guards = [];
  for (let d = -1; d < days; d += 1) {
    const day = new Date(todayLocal.getTime() + d * 86400000);
    if (!schedule.days.includes(day.getUTCDay())) continue;
    const startsAt = localDate(day, schedule.open);
    const endsAt = schedule.close === '23:59' ? new Date(startsAt.getTime() + 86400000) : localDate(day, schedule.close);
    for (const specialty of schedule.specialties) guards.push({ specialty, startsAt, endsAt, status: 'ACTIVA' });
  }
  return guards;
}

export async function seed({ silent = true } = {}) {
  const log = (...a) => !silent && console.log('[seed]', ...a);
  const now = new Date();

  // Centros (upsert por código; las guardias se regeneran para que la demo siempre tenga datos vigentes)
  const centersByCode = new Map();
  for (const a of AMBULATORIES) {
    const { coordinates, guardSchedule, ...data } = a;
    const doc = await Ambulatory.findOneAndUpdate(
      { code: a.code },
      {
        $set: {
          ...data,
          location: { type: 'Point', coordinates },
          guards: buildGuards(guardSchedule, { now }),
          isActive: true,
          isDemoData: true,
          lastReportedAt: now,
        },
      },
      { upsert: true, returnDocument: 'after', runValidators: true },
    );
    centersByCode.set(a.code, doc);
  }

  // Catálogo + inventario
  for (const [si, s] of SUPPLIES.entries()) {
    const { baseQuantity, onlyAt, ...data } = s;
    const supply = await Supply.findOneAndUpdate(
      { code: s.code },
      { $set: { ...data, requiresPrescription: Boolean(s.requiresPrescription), isActive: true } },
      { upsert: true, returnDocument: 'after', runValidators: true },
    );
    for (const [ci, a] of AMBULATORIES.entries()) {
      if (onlyAt && !onlyAt.includes(a.code)) continue;
      const quantity = Math.max(0, baseQuantity + ci * 7 - si * 11);
      let stock = await SupplyStock.findOne({ ambulatoryId: centersByCode.get(a.code)._id, supplyId: supply._id });
      stock ??= new SupplyStock({ ambulatoryId: centersByCode.get(a.code)._id, supplyId: supply._id });
      Object.assign(stock, { quantity, lowStockThreshold: Math.max(3, Math.round(baseQuantity * 0.15)), reportedAt: now });
      await stock.save();
    }
  }

  // Protocolos RAG (se indexan solo si no existen con el mismo título)
  let indexed = 0;
  for (const p of PROTOCOLS) {
    if (await ProtocolDocument.exists({ title: p.title, status: 'INDEXADO' })) continue;
    await indexProtocol({ title: p.title, source: p.source, category: p.category, version: 'demo-2026.1', text: p.text, isDemo: true });
    indexed += 1;
  }

  // Comités de salud (demo, canal REGISTRO)
  for (const c of COMMITTEES) {
    await Committee.findOneAndUpdate({ name: c.name }, { $set: { ...c, isActive: true, isDemoData: true } }, { upsert: true, runValidators: true });
  }

  // Jornadas de demostración en los próximos días (se recrean si ya pasaron)
  const localNow = new Date(now.getTime() - VET_OFFSET_MS);
  const todayLocal = new Date(Date.UTC(localNow.getUTCFullYear(), localNow.getUTCMonth(), localNow.getUTCDate()));
  for (const j of CAMPAIGNS) {
    const day = new Date(todayLocal.getTime() + j.inDays * 86400000);
    const { center, inDays, from, to, ...data } = j;
    await Campaign.findOneAndUpdate(
      { title: j.title, isDemoData: true },
      {
        $set: {
          ...data,
          ambulatoryId: centersByCode.get(center)?._id,
          startsAt: localDate(day, from),
          endsAt: localDate(day, to),
          status: 'PROGRAMADA',
          isDemoData: true,
        },
      },
      { upsert: true, runValidators: true },
    );
  }

  // Administrador inicial
  let adminPassword = null;
  if (!(await User.exists({ role: 'admin' }))) {
    adminPassword = env.SEED_ADMIN_PASSWORD ?? `Coro-${crypto.randomBytes(6).toString('base64url')}9`;
    const admin = new User({ fullName: 'Administrador Coro Salud', email: env.SEED_ADMIN_EMAIL, role: 'admin' });
    await admin.setPassword(adminPassword);
    await admin.save();
    if (!env.SEED_ADMIN_PASSWORD && !silent) {
      console.log(`[seed] Usuario admin creado: ${env.SEED_ADMIN_EMAIL} / contraseña temporal: ${adminPassword}  (cámbiala; no se volverá a mostrar)`);
    } else {
      log(`Usuario admin creado: ${env.SEED_ADMIN_EMAIL} (contraseña tomada de SEED_ADMIN_PASSWORD)`);
    }
  }

  const summary = {
    committees: await Committee.countDocuments(),
    campaigns: await Campaign.countDocuments(),
    ambulatories: await Ambulatory.countDocuments(),
    supplies: await Supply.countDocuments(),
    stocks: await SupplyStock.countDocuments(),
    protocols: await ProtocolDocument.countDocuments({ status: 'INDEXADO' }),
    newlyIndexed: indexed,
  };
  log(`Listo: ${summary.ambulatories} centros, ${summary.supplies} insumos, ${summary.stocks} registros de inventario, ${summary.protocols} protocolos.`);
  log('Datos de DEMOSTRACIÓN: coordenadas aproximadas y horarios sin verificar.');
  return summary;
}

// Ejecución directa: node seeders/seed.js
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const { connectDatabase, disconnectDatabase } = await import('../databases/mongo.js');
  try {
    await connectDatabase();
    await seed({ silent: false });
  } catch (err) {
    console.error('[seed] Falló:', err?.message ?? err);
    process.exitCode = 1;
  } finally {
    await disconnectDatabase();
  }
}
