import { Router } from 'express';
import { z } from 'zod';
import { CAMPAIGN_STATES, CAMPAIGN_TYPES, Campaign } from './campaign.model.js';
import { Ambulatory } from '../ambulatories/ambulatory.model.js';
import { notifyCampaign } from '../notifications/notifier.service.js';
import { findEthicsViolations } from '../ai/config/ethics.js';
import { requireAuth, requireRole } from '../../middlewares/auth.js';
import { IdParamsSchema, ObjectIdSchema, validate } from '../../helpers/validate.js';
import { PARISHES } from '../../helpers/geo.js';
import { badRequest, forbidden, notFound } from '../../helpers/errors.js';

const ethicalText = (max) =>
  z
    .string()
    .trim()
    .max(max)
    .refine((t) => findEthicsViolations(t).length === 0, {
      message: 'El texto no puede indicar medicamentos, dosis ni diagnósticos.',
    });

const BaseCampaign = z.object({
  type: z.enum(CAMPAIGN_TYPES),
  title: ethicalText(150).pipe(z.string().min(5, 'El título es muy corto')),
  description: ethicalText(1000).optional(),
  ambulatoryId: ObjectIdSchema.optional(),
  place: z.string().trim().max(200).optional(),
  parishes: z.array(z.enum(PARISHES)).min(1, 'Indica al menos una parroquia').max(5),
  startsAt: z.coerce.date(),
  endsAt: z.coerce.date(),
  targetGroup: z.string().trim().max(120).optional(),
  relatedAlertId: ObjectIdSchema.optional(),
});

const CreateCampaignSchema = BaseCampaign.extend({ notify: z.boolean().default(true) })
  .refine((c) => c.endsAt > c.startsAt, { message: 'La jornada debe terminar después de empezar', path: ['endsAt'] })
  .refine((c) => c.endsAt.getTime() > Date.now(), { message: 'La jornada ya terminó', path: ['endsAt'] })
  .refine((c) => c.ambulatoryId || c.place, { message: 'Indica el centro o el lugar de la jornada', path: ['place'] });

const UpdateCampaignSchema = BaseCampaign.partial()
  .extend({ campaignState: z.enum(CAMPAIGN_STATES).optional() })
  .refine((v) => Object.keys(v).length > 0, { message: 'No se envió ningún cambio' });

const ListSchema = z.object({
  parish: z.enum(PARISHES).optional(),
  type: z.enum(CAMPAIGN_TYPES).optional(),
  includePast: z.enum(['true', 'false']).transform((v) => v === 'true').default(false),
  limit: z.coerce.number().int().min(1).max(100).default(30),
});

const STAFF = ['epidemiologo', 'admin', 'coordinador_ambulatorio'];

export function presentCampaign(c) {
  const center = c.ambulatoryId && typeof c.ambulatoryId === 'object' && 'name' in c.ambulatoryId ? c.ambulatoryId : null;
  return {
    id: String(c._id),
    type: c.type,
    title: c.title,
    description: c.description,
    ambulatory: center ? { id: String(center._id), name: center.name } : null,
    place: c.place,
    parishes: c.parishes,
    startsAt: c.startsAt,
    endsAt: c.endsAt,
    targetGroup: c.targetGroup,
    campaignState: c.campaignState,
    notifiedAt: c.notifiedAt ?? null,
    relatedAlertId: c.relatedAlertId ? String(c.relatedAlertId) : null,
    isDemoData: Boolean(c.isDemoData),
  };
}

/** Un coordinador solo programa jornadas en su propio centro. */
function assertCanManage(user, ambulatoryId) {
  if (user.role !== 'coordinador_ambulatorio') return;
  if (!ambulatoryId || String(ambulatoryId) !== user.ambulatoryId) {
    throw forbidden('Como coordinador solo puedes programar jornadas en tu propio centro.');
  }
}

const router = Router();

/** GET /api/campaigns — próximas jornadas (público). */
router.get('/', validate(ListSchema, 'query'), async (req, res) => {
  const { parish, type, includePast, limit } = req.valid.query;
  const filter = { status: true };
  if (parish) filter.parishes = parish;
  if (type) filter.type = type;
  if (!includePast) {
    filter.endsAt = { $gte: new Date() };
    filter.campaignState = { $in: ['PROGRAMADA', 'EN_CURSO'] };
  }
  const list = await Campaign.find(filter).sort({ startsAt: 1 }).limit(limit).populate('ambulatoryId', 'name');
  res.json({ ok: true, count: list.length, data: list.map(presentCampaign) });
});

router.get('/:id', validate(IdParamsSchema, 'params'), async (req, res) => {
  const c = await Campaign.findById(req.valid.params.id).populate('ambulatoryId', 'name');
  if (!c) throw notFound('La jornada');
  res.json({ ok: true, data: presentCampaign(c) });
});

/** POST /api/campaigns — programa una jornada y avisa a los comités de las parroquias. */
router.post('/', requireAuth, requireRole(...STAFF), validate(CreateCampaignSchema), async (req, res) => {
  const { notify, ...data } = req.valid.body;
  assertCanManage(req.user, data.ambulatoryId);
  if (data.ambulatoryId && !(await Ambulatory.exists({ _id: data.ambulatoryId }))) throw notFound('El centro de salud');
  const campaign = await Campaign.create({ ...data, createdBy: req.user.id });
  const notifications = notify
    ? await notifyCampaign(campaign, { event: 'JORNADA_PROGRAMADA', createdBy: req.user.id, io: req.app.get('io') })
    : null;
  req.app.get('io')?.emit('campaign:updated', { id: String(campaign._id), campaignState: campaign.campaignState });
  await campaign.populate('ambulatoryId', 'name');
  res.status(201).json({ ok: true, data: { campaign: presentCampaign(campaign), notifications } });
});

/** PATCH /api/campaigns/:id — cambia datos o estado; si se cancela, avisa la suspensión. */
router.patch('/:id', requireAuth, requireRole(...STAFF), validate(IdParamsSchema, 'params'), validate(UpdateCampaignSchema), async (req, res) => {
  const campaign = await Campaign.findById(req.valid.params.id);
  if (!campaign) throw notFound('La jornada');
  assertCanManage(req.user, campaign.ambulatoryId);
  const wasCancelled = campaign.campaignState === 'CANCELADA';
  Object.assign(campaign, req.valid.body);
  if (campaign.endsAt <= campaign.startsAt) throw badRequest('La jornada debe terminar después de empezar.');
  await campaign.save();
  let notifications = null;
  if (!wasCancelled && campaign.campaignState === 'CANCELADA') {
    notifications = await notifyCampaign(campaign, { event: 'JORNADA_CANCELADA', createdBy: req.user.id, io: req.app.get('io') });
  }
  req.app.get('io')?.emit('campaign:updated', { id: String(campaign._id), campaignState: campaign.campaignState });
  await campaign.populate('ambulatoryId', 'name');
  res.json({ ok: true, data: { campaign: presentCampaign(campaign), notifications } });
});

/** POST /api/campaigns/:id/notify — avisa a comités que aún no recibieron la jornada (idempotente). */
router.post('/:id/notify', requireAuth, requireRole(...STAFF), validate(IdParamsSchema, 'params'), async (req, res) => {
  const campaign = await Campaign.findById(req.valid.params.id);
  if (!campaign) throw notFound('La jornada');
  assertCanManage(req.user, campaign.ambulatoryId);
  if (campaign.campaignState === 'CANCELADA') throw badRequest('La jornada está cancelada.');
  const notifications = await notifyCampaign(campaign, { createdBy: req.user.id, io: req.app.get('io') });
  res.json({ ok: true, data: { notifications } });
});

export default router;
