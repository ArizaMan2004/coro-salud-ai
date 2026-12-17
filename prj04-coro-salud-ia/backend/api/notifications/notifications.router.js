import { Router } from 'express';
import { z } from 'zod';
import { NOTIFICATION_KINDS, NOTIFICATION_STATES, Notification, presentNotification } from './notification.model.js';
import { broadcast, retryNotification } from './notifier.service.js';
import { findEthicsViolations } from '../ai/config/ethics.js';
import { requireAuth, requireRole } from '../../middlewares/auth.js';
import { IdParamsSchema, validate } from '../../helpers/validate.js';
import { PARISHES } from '../../helpers/geo.js';
import { env } from '../../config/env.js';
import { badRequest, notFound } from '../../helpers/errors.js';

const ListSchema = z.object({
  notificationState: z.enum(NOTIFICATION_STATES).optional(),
  kind: z.enum(NOTIFICATION_KINDS).optional(),
  limit: z.coerce.number().int().min(1).max(200).default(50),
});

const BroadcastSchema = z.object({
  parishes: z.array(z.enum(PARISHES)).min(1).max(5),
  title: z.string().trim().min(5).max(120),
  message: z.string().trim().min(10).max(1500),
});

const router = Router();
router.use(requireAuth, requireRole('epidemiologo', 'admin'));

/** GET /api/notifications — bandeja de salida del conector de avisos. */
router.get('/', validate(ListSchema, 'query'), async (req, res) => {
  const { notificationState, kind, limit } = req.valid.query;
  const filter = { status: true };
  if (notificationState) filter.notificationState = notificationState;
  if (kind) filter.kind = kind;
  const list = await Notification.find(filter).sort({ createdAt: -1 }).limit(limit).lean();
  const counts = await Notification.aggregate([{ $match: { status: true } }, { $group: { _id: '$notificationState', n: { $sum: 1 } } }]);
  res.json({
    ok: true,
    delivery: env.NOTIFY_DELIVERY,
    totals: Object.fromEntries(counts.map((c) => [c._id, c.n])),
    data: list.map(presentNotification),
  });
});

/**
 * POST /api/notifications/broadcast — aviso libre a los comités de una o más parroquias.
 * El texto pasa por la misma aduana ética que el orientador.
 */
router.post('/broadcast', validate(BroadcastSchema), async (req, res) => {
  const { parishes, title, message } = req.valid.body;
  const violations = findEthicsViolations(`${title}. ${message}`);
  if (violations.length) {
    throw badRequest('El aviso no puede indicar medicamentos, dosis ni diagnósticos.', {
      suggestion: 'Reformula el aviso con orientación preventiva y derivación a los centros de salud.',
      details: violations.map((v) => ({ field: 'message', message: v.label })),
    });
  }
  const summary = await broadcast({ parishes, title, message, createdBy: req.user.id, io: req.app.get('io') });
  res.status(201).json({ ok: true, data: summary });
});

/** POST /api/notifications/:id/retry — reintenta un aviso FALLIDO. */
router.post('/:id/retry', validate(IdParamsSchema, 'params'), async (req, res) => {
  const n = await Notification.findById(req.valid.params.id);
  if (!n) throw notFound('El aviso');
  if (n.notificationState !== 'FALLIDO') throw badRequest('Solo se pueden reintentar avisos fallidos.');
  await retryNotification(n);
  res.json({ ok: true, data: presentNotification(n) });
});

export default router;
