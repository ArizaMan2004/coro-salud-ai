import { Router } from 'express';
import { z } from 'zod';
import { rateLimit } from 'express-rate-limit';
import { Delivery, newDeliveryCode, parseDeliveryCode, qrPayloadFor } from './delivery.model.js';
import { Ambulatory } from '../ambulatories/ambulatory.model.js';
import { Supply, SupplyStock } from '../ambulatories/supply.model.js';
import { findEthicsViolations } from '../ai/config/ethics.js';
import { requireAuth, requireOwnAmbulatory, requireRole } from '../../middlewares/auth.js';
import { IdParamsSchema, ObjectIdSchema, validate } from '../../helpers/validate.js';
import { AppError, badRequest, conflict, forbidden, notFound } from '../../helpers/errors.js';
import { env } from '../../config/env.js';

const CreateSchema = z.object({
  supplyId: ObjectIdSchema,
  quantity: z.number().int().min(1).max(1000),
  notes: z
    .string()
    .trim()
    .max(200)
    .refine((t) => findEthicsViolations(t).length === 0, { message: 'La nota no puede indicar dosis ni diagnósticos.' })
    .optional(),
});

const VoidSchema = z.object({ reason: z.string().trim().min(5, 'Indica el motivo').max(200), restock: z.boolean().default(true) });

/** Evita que alguien pruebe códigos al azar. */
const verifyLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 60,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  skip: () => env.NODE_ENV === 'test',
  handler: (_req, _res, next) =>
    next(new AppError(429, 'DEMASIADAS_PETICIONES', 'Demasiadas verificaciones seguidas.', { suggestion: 'Espera unos minutos.' })),
});

async function present(d, { full = false } = {}) {
  const [center, supply] = await Promise.all([Ambulatory.findById(d.ambulatoryId).lean(), Supply.findById(d.supplyId).lean()]);
  return {
    ...(full && { id: String(d._id), code: d.code, qrPayload: qrPayloadFor(d.code), notes: d.notes, verifications: d.verifications }),
    deliveryState: d.deliveryState,
    supply: supply ? { id: String(supply._id), name: supply.name, presentation: supply.presentation } : null,
    quantity: d.quantity,
    center: center ? { id: String(center._id), name: center.name, parish: center.parish } : null,
    deliveredAt: d.deliveredAt,
    ...(d.deliveryState === 'ANULADA' && { voidReason: d.voidReason }),
  };
}

const router = Router();

/**
 * GET /api/deliveries/verify/:code — verificación pública del comprobante.
 * Acepta el código, "CORO-ENT-<código>" o la URL completa codificada en el QR.
 */
router.get('/verify/:code', verifyLimiter, async (req, res) => {
  const code = parseDeliveryCode(decodeURIComponent(req.params.code));
  if (!code) throw badRequest('El código no tiene el formato de un comprobante de Coro Salud.');
  const d = await Delivery.findOne({ code });
  if (!d) {
    return res.json({
      ok: true,
      data: { valid: false, message: 'Este comprobante no existe en el sistema. Puede ser falso o estar mal copiado.' },
    });
  }
  d.verifications += 1;
  d.lastVerifiedAt = new Date();
  await d.save();
  const valid = d.deliveryState === 'VALIDA';
  res.json({
    ok: true,
    data: {
      valid,
      message: valid ? 'Comprobante válido: la entrega está registrada en la red de salud pública.' : 'Este comprobante fue ANULADO por el centro de salud.',
      delivery: await present(d),
    },
  });
});

/** GET /api/deliveries/ambulatory/:id — entregas recientes de un centro (personal del centro / admin). */
router.get(
  '/ambulatory/:id',
  requireAuth,
  requireRole('coordinador_ambulatorio', 'admin'),
  validate(IdParamsSchema, 'params'),
  requireOwnAmbulatory,
  async (req, res) => {
    const list = await Delivery.find({ ambulatoryId: req.valid.params.id, status: true }).sort({ deliveredAt: -1 }).limit(50);
    res.json({ ok: true, data: await Promise.all(list.map((d) => present(d, { full: true }))) });
  },
);

/**
 * POST /api/deliveries/ambulatory/:id — registra una entrega, descuenta el inventario
 * y devuelve el comprobante con el contenido del QR. Emite `supply:updated`.
 */
router.post(
  '/ambulatory/:id',
  requireAuth,
  requireRole('coordinador_ambulatorio', 'admin'),
  validate(IdParamsSchema, 'params'),
  requireOwnAmbulatory,
  validate(CreateSchema),
  async (req, res) => {
    const ambulatoryId = req.valid.params.id;
    const { supplyId, quantity, notes } = req.valid.body;
    if (!(await Ambulatory.exists({ _id: ambulatoryId }))) throw notFound('El centro de salud');
    const stock = await SupplyStock.findOne({ ambulatoryId, supplyId });
    if (!stock) throw notFound('El insumo en el inventario de este centro');
    if (stock.stockState === 'AGOTADO' || stock.quantity < quantity) {
      throw conflict(`No hay existencia suficiente (quedan ${stock.quantity}).`, { suggestion: 'Actualiza el inventario o entrega una cantidad menor.' });
    }

    stock.quantity -= quantity;
    stock.reportedAt = new Date();
    stock.reportedBy = req.user.id;
    await stock.save();

    const d = await Delivery.create({ code: newDeliveryCode(), ambulatoryId, supplyId, quantity, notes, deliveredBy: req.user.id });
    req.app.get('io')?.emit('supply:updated', { ambulatoryId, supplyId, stockState: stock.stockState, quantity: stock.quantity, reportedAt: stock.reportedAt });
    res.status(201).json({ ok: true, data: await present(d, { full: true }) });
  },
);

/** PATCH /api/deliveries/:id/void — anula un comprobante (y opcionalmente devuelve la existencia). */
router.patch('/:id/void', requireAuth, requireRole('coordinador_ambulatorio', 'admin'), validate(IdParamsSchema, 'params'), validate(VoidSchema), async (req, res) => {
  const d = await Delivery.findById(req.valid.params.id);
  if (!d) throw notFound('El comprobante');
  if (req.user.role !== 'admin' && String(d.ambulatoryId) !== req.user.ambulatoryId) {
    throw forbidden('Solo puedes anular comprobantes de tu propio centro.');
  }
  if (d.deliveryState === 'ANULADA') throw badRequest('El comprobante ya estaba anulado.');
  d.deliveryState = 'ANULADA';
  d.voidReason = req.valid.body.reason;
  await d.save();
  if (req.valid.body.restock) {
    const stock = await SupplyStock.findOne({ ambulatoryId: d.ambulatoryId, supplyId: d.supplyId });
    if (stock) {
      stock.quantity += d.quantity;
      await stock.save();
    }
  }
  res.json({ ok: true, data: await present(d, { full: true }) });
});

export default router;
