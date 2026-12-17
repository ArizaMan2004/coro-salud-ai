import { CommunityReport, REPORT_TTL_DAYS } from '../api/epidemic-alerts/epidemic.models.js';
import { Notification, NOTIFICATION_RETENTION_DAYS } from '../api/notifications/notification.model.js';
import { DispatchLog, LOG_RETENTION_DAYS } from '../api/ai/dispatchLog.model.js';

const DAY = 24 * 3600 * 1000;

/**
 * Retención de datos SIN borrado físico (política de la cátedra).
 * - Reportes comunitarios con más de REPORT_TTL_DAYS días: status=false y se les quita
 *   el vector y los conceptos (minimización de datos; quedan solo agregados).
 * - Avisos (180 días) y bitácora del orientador (90 días): status=false.
 */
export async function runRetention(now = new Date()) {
  const before = (days) => new Date(now.getTime() - days * DAY);
  const [reports, notifications, logs] = await Promise.all([
    CommunityReport.updateMany(
      { status: true, createdAt: { $lt: before(REPORT_TTL_DAYS) } },
      { $set: { status: false }, $unset: { embedding: 1, concepts: 1 } },
    ),
    Notification.updateMany({ status: true, createdAt: { $lt: before(NOTIFICATION_RETENTION_DAYS) } }, { status: false }),
    DispatchLog.updateMany({ status: true, createdAt: { $lt: before(LOG_RETENTION_DAYS) } }, { status: false }),
  ]);
  return { reports: reports.modifiedCount, notifications: notifications.modifiedCount, logs: logs.modifiedCount };
}

/** Ejecuta la retención al arrancar y luego cada 24 h. Devuelve el temporizador (para detenerlo). */
export function startRetentionJob() {
  const tick = () =>
    runRetention()
      .then((r) => {
        if (r.reports || r.notifications || r.logs) console.log('[cron] Retención lógica aplicada:', r);
      })
      .catch((err) => console.error('[cron] Retención falló:', err.message));
  tick();
  const timer = setInterval(tick, DAY);
  timer.unref();
  return timer;
}
