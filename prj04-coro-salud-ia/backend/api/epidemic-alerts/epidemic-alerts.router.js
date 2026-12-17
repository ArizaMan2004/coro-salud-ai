import { Router } from 'express';
import { z } from 'zod';
import { AGE_RANGES, ALERT_STATES, EpidemicAlert, SYMPTOM_CATEGORIES } from './epidemic.models.js';
import { presentAlert, reportStats, submitReport } from './radar.service.js';
import { detectRedFlags, emergencyMessage } from '../ai/agents/redFlagAgent.js';
import { nearestEmergency } from '../ambulatories/ambulatories.service.js';
import { DISCLAIMER } from '../ai/config/ethics.js';
import { optionalAuth, requireAuth, requireRole } from '../../middlewares/auth.js';
import { reportLimiter } from '../../middlewares/rateLimits.js';
import { IdParamsSchema, validate } from '../../helpers/validate.js';
import { LatLngSchema, PARISHES } from '../../helpers/geo.js';
import { notFound } from '../../helpers/errors.js';

const ReportSchema = z.object({
  text: z.string().trim().min(10, 'Describe los síntomas con al menos 10 caracteres').max(600),
  location: LatLngSchema,
  ageRange: z.enum(AGE_RANGES).default('NO_INDICA'),
  affectedCount: z.number().int().min(1).max(20).default(1),
  source: z.enum(['WEB', 'MOVIL']).default('WEB'),
});

const ListSchema = z.object({
  alertState: z.enum(ALERT_STATES).optional(),
  parish: z.enum(PARISHES).optional(),
  symptomCategory: z.enum(SYMPTOM_CATEGORIES).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

const UpdateStateSchema = z.object({
  alertState: z.enum(ALERT_STATES),
  note: z.string().trim().max(500).optional(),
});

const STAFF = ['epidemiologo', 'admin'];
const isStaff = (req) => STAFF.includes(req.user?.role);

const router = Router();

/**
 * POST /api/epidemic-alerts/reports — reporte comunitario anónimo.
 * Banderas rojas primero: un reporte con signos críticos NO se guarda como señal
 * comunitaria; se responde con el protocolo de emergencia.
 */
router.post('/reports', reportLimiter, validate(ReportSchema), async (req, res) => {
  const { text, location, ageRange, affectedCount, source } = req.valid.body;
  const flags = detectRedFlags(text);
  if (flags.length) {
    const center = await nearestEmergency(location);
    return res.json({
      ok: true,
      data: { accepted: false, emergency: true, redFlags: flags, message: emergencyMessage(flags, center), disclaimer: DISCLAIMER },
    });
  }
  const { report, alert, clusterSize } = await submitReport(
    { text, lat: location.lat, lng: location.lng, ageRange, affectedCount, source },
    { io: req.app.get('io') },
  );
  return res.status(201).json({
    ok: true,
    data: {
      accepted: true,
      emergency: false,
      symptomCategory: report.symptomCategory,
      parish: report.parish,
      clusterSize,
      alert: alert ? presentAlert(alert) : null,
      message: 'Gracias. Tu reporte anónimo ayuda a detectar a tiempo brotes en tu comunidad.',
      disclaimer: DISCLAIMER,
    },
  });
});

/** GET /api/epidemic-alerts/stats — totales de 24 h por parroquia y categoría. */
router.get('/stats', async (_req, res) => {
  res.json({ ok: true, data: await reportStats() });
});

/**
 * GET /api/epidemic-alerts — alertas. Público: solo ACTIVA y EN_SEGUIMIENTO.
 * Epidemiólogo/admin: cualquier estado y detalle completo.
 */
router.get('/', optionalAuth, validate(ListSchema, 'query'), async (req, res) => {
  const { alertState, parish, symptomCategory, limit } = req.valid.query;
  const staff = isStaff(req);
  const filter = { status: true };
  if (alertState) filter.alertState = staff || ['ACTIVA', 'EN_SEGUIMIENTO'].includes(alertState) ? alertState : '__none__';
  else if (!staff) filter.alertState = { $in: ['ACTIVA', 'EN_SEGUIMIENTO'] };
  if (parish) filter.parish = parish;
  if (symptomCategory) filter.symptomCategory = symptomCategory;
  const alerts = await EpidemicAlert.find(filter).sort({ updatedAt: -1 }).limit(limit);
  res.json({ ok: true, count: alerts.length, data: alerts.map((a) => presentAlert(a, { full: staff })) });
});

/** GET /api/epidemic-alerts/:id — detalle (epidemiólogo/admin). */
router.get('/:id', requireAuth, requireRole(...STAFF), validate(IdParamsSchema, 'params'), async (req, res) => {
  const alert = await EpidemicAlert.findById(req.valid.params.id);
  if (!alert) throw notFound('La alerta');
  res.json({ ok: true, data: presentAlert(alert, { full: true }) });
});

/** PATCH /api/epidemic-alerts/:id — gestiona el estado. Emite `epidemic:alert:updated`. */
router.patch(
  '/:id',
  requireAuth,
  requireRole(...STAFF),
  validate(IdParamsSchema, 'params'),
  validate(UpdateStateSchema),
  async (req, res) => {
    const alert = await EpidemicAlert.findById(req.valid.params.id);
    if (!alert) throw notFound('La alerta');
    const { alertState, note } = req.valid.body;
    alert.alertState = alertState;
    alert.handledBy = req.user.id;
    alert.history.push({ alertState, note, by: req.user.id, at: new Date() });
    await alert.save();
    const payload = presentAlert(alert);
    req.app.get('io')?.emit('epidemic:alert:updated', payload);
    res.json({ ok: true, data: presentAlert(alert, { full: true }) });
  },
);

export default router;
