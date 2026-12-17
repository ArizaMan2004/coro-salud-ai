import { Router } from 'express';
import { z } from 'zod';
import { CHANNELS, Committee, presentCommittee } from './committee.model.js';
import { requireAuth, requireRole } from '../../middlewares/auth.js';
import { IdParamsSchema, validate } from '../../helpers/validate.js';
import { PARISHES } from '../../helpers/geo.js';
import { env } from '../../config/env.js';
import { notFound } from '../../helpers/errors.js';

const ContactSchema = z
  .object({
    channel: z.enum(CHANNELS),
    target: z.string().trim().min(1).max(300),
    label: z.string().trim().max(80).optional(),
  })
  .superRefine((c, ctx) => {
    const bad = (message) => ctx.addIssue({ code: 'custom', path: ['target'], message });
    if (c.channel === 'EMAIL' && !z.email().safeParse(c.target).success) bad('Correo inválido');
    if (c.channel === 'TELEGRAM' && !/^-?\d{5,20}$|^@[A-Za-z0-9_]{5,32}$/.test(c.target)) bad('Usa el chat_id numérico o el @canal de Telegram');
    if (c.channel === 'WEBHOOK') {
      let url;
      try {
        url = new URL(c.target);
      } catch {
        return bad('URL inválida');
      }
      // En producción solo HTTPS; en desarrollo se permite http para pruebas locales.
      if (url.protocol !== 'https:' && !(env.NODE_ENV !== 'production' && url.protocol === 'http:')) bad('El webhook debe usar https');
    }
  });

const CommitteeSchema = z.object({
  name: z.string().trim().min(3).max(120),
  parishes: z.array(z.enum(PARISHES)).min(1).max(5),
  contacts: z.array(ContactSchema).min(1).max(10),
  subscriptions: z.array(z.enum(['ALERTA', 'JORNADA', 'AVISO'])).min(1).default(['ALERTA', 'JORNADA', 'AVISO']),
  status: z.boolean().default(true),
});

const router = Router();
router.use(requireAuth);

/** GET /api/committees — epidemiología ve los comités con contactos enmascarados; administración, completos. */
router.get('/', requireRole('epidemiologo', 'admin'), async (req, res) => {
  const list = await Committee.find().sort({ status: -1, name: 1 }).lean();
  res.json({ ok: true, data: list.map((c) => presentCommittee(c, { full: req.user.role === 'admin' })) });
});

router.post('/', requireRole('admin'), validate(CommitteeSchema), async (req, res) => {
  const c = await Committee.create(req.valid.body);
  res.status(201).json({ ok: true, data: presentCommittee(c, { full: true }) });
});

router.patch('/:id', requireRole('admin'), validate(IdParamsSchema, 'params'), validate(CommitteeSchema.partial()), async (req, res) => {
  const c = await Committee.findById(req.valid.params.id);
  if (!c) throw notFound('El comité');
  Object.assign(c, req.valid.body);
  await c.save();
  res.json({ ok: true, data: presentCommittee(c, { full: true }) });
});

/** DELETE /api/committees/:id — baja lógica (status=false): el comité deja de recibir avisos. */
router.delete('/:id', requireRole('admin'), validate(IdParamsSchema, 'params'), async (req, res) => {
  const c = await Committee.findOneAndUpdate({ _id: req.valid.params.id, status: true }, { status: false }, { returnDocument: 'after' });
  if (!c) throw notFound('El comité');
  res.json({ ok: true, data: presentCommittee(c, { full: true }) });
});

export default router;
