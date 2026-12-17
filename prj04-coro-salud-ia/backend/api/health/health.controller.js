import mongoose from 'mongoose';
import { env } from '../../config/env.js';
import { DB_NAME } from '../../databases/mongoDb/connection.js';

/** GET /api/health — estado del servicio y de la base (200 si conecta, 503 si no). */
export const health = (_req, res) => {
  const dbUp = mongoose.connection.readyState === 1;
  res.status(dbUp ? 200 : 503).json({
    ok: dbUp,
    status: dbUp ? 'ok' : 'degraded',
    service: 'prj04-coro-salud-ia',
    port: env.PORT,
    database: { name: DB_NAME, connected: dbUp },
    aiProvider: env.AI_PROVIDER,
    notifyDelivery: env.NOTIFY_DELIVERY,
    uptime: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  });
};
