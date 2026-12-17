import { Router } from 'express';
import { Ambulatory, presentAmbulatory } from './ambulatory.model.js';
import { Supply, SupplyStock } from './supply.model.js';
import {
  CreateAmbulatorySchema,
  CreateSupplySchema,
  ListQuerySchema,
  NearestQuerySchema,
  ReplaceGuardsSchema,
  SupplySearchSchema,
  UpdateAmbulatorySchema,
  UpsertStockSchema,
} from './ambulatories.schema.js';
import {
  listAmbulatories,
  nearestOpen,
  presentSupply,
  searchAvailability,
  stockOfCenter,
} from './ambulatories.service.js';
import { requireAuth, requireOwnAmbulatory, requireRole } from '../../middlewares/auth.js';
import { IdParamsSchema, validate } from '../../helpers/validate.js';
import { badRequest, conflict, notFound } from '../../helpers/errors.js';

const router = Router();
const byId = validate(IdParamsSchema, 'params');

/* ───────────── Consultas públicas (ciudadanos, sin login) ───────────── */

/** GET /api/ambulatories — lista con filtros (especialidad, parroquia, tipo, abiertos ahora, distancia). */
router.get('/', validate(ListQuerySchema, 'query'), async (req, res) => {
  const data = await listAmbulatories(req.valid.query);
  res.json({ ok: true, count: data.length, data });
});

/** GET /api/ambulatories/nearest?lat&lng&specialty — centros abiertos más cercanos. */
router.get('/nearest', validate(NearestQuerySchema, 'query'), async (req, res) => {
  const data = await nearestOpen(req.valid.query);
  res.json({ ok: true, count: data.length, data });
});

/** GET /api/ambulatories/supplies — catálogo de insumos. */
router.get('/supplies', async (_req, res) => {
  const supplies = await Supply.find({ status: true }).sort({ category: 1, name: 1 }).lean();
  res.json({ ok: true, data: supplies.map(presentSupply) });
});

/** GET /api/ambulatories/supplies/availability?q=...&lat&lng — dónde hay un insumo. */
router.get('/supplies/availability', validate(SupplySearchSchema, 'query'), async (req, res) => {
  const data = await searchAvailability(req.valid.query);
  res.json({ ok: true, ...data });
});

/** GET /api/ambulatories/:id — detalle del centro + inventario. */
router.get('/:id', byId, async (req, res) => {
  const doc = await Ambulatory.findById(req.valid.params.id);
  if (!doc) throw notFound('El centro de salud');
  // Guardias vigentes y futuras (la consola de gestión las edita y las reemplaza completas).
  const since = Date.now() - 24 * 3600 * 1000;
  const guards = doc.guards
    .filter((g) => g.endsAt.getTime() >= since)
    .sort((a, b) => a.startsAt - b.startsAt)
    .map((g) => ({ id: String(g._id), specialty: g.specialty, startsAt: g.startsAt, endsAt: g.endsAt, guardState: g.guardState, notes: g.notes }));
  res.json({ ok: true, data: { ...presentAmbulatory(doc), guards, stock: await stockOfCenter(doc._id) } });
});

/* ───────────── Administración (personal autenticado) ───────────── */

/** POST /api/ambulatories/supplies — crea un insumo en el catálogo (admin). */
router.post('/supplies', requireAuth, requireRole('admin'), validate(CreateSupplySchema), async (req, res) => {
  if (await Supply.exists({ code: req.valid.body.code.toUpperCase() })) throw conflict('Ya existe un insumo con ese código.');
  const supply = await Supply.create(req.valid.body);
  res.status(201).json({ ok: true, data: presentSupply(supply) });
});

/** POST /api/ambulatories — registra un centro (admin). */
router.post('/', requireAuth, requireRole('admin'), validate(CreateAmbulatorySchema), async (req, res) => {
  if (await Ambulatory.exists({ code: req.valid.body.code.toUpperCase() })) throw conflict('Ya existe un centro con ese código.');
  const doc = await Ambulatory.create({ ...req.valid.body, updatedBy: req.user.id, lastReportedAt: new Date() });
  res.status(201).json({ ok: true, data: presentAmbulatory(doc) });
});

/** PATCH /api/ambulatories/:id — datos generales (admin o coordinador del centro). */
router.patch(
  '/:id',
  requireAuth,
  requireRole('admin', 'coordinador_ambulatorio'),
  byId,
  requireOwnAmbulatory,
  validate(UpdateAmbulatorySchema),
  async (req, res) => {
    const doc = await Ambulatory.findById(req.valid.params.id);
    if (!doc) throw notFound('El centro de salud');
    Object.assign(doc, req.valid.body, { updatedBy: req.user.id, lastReportedAt: new Date() });
    await doc.save();
    res.json({ ok: true, data: presentAmbulatory(doc) });
  },
);

/** PUT /api/ambulatories/:id/guards — publica las guardias del centro. Emite `ambulatory:updated`. */
router.put(
  '/:id/guards',
  requireAuth,
  requireRole('admin', 'coordinador_ambulatorio'),
  byId,
  requireOwnAmbulatory,
  validate(ReplaceGuardsSchema),
  async (req, res) => {
    const doc = await Ambulatory.findById(req.valid.params.id);
    if (!doc) throw notFound('El centro de salud');
    doc.guards = req.valid.body.guards;
    doc.updatedBy = req.user.id;
    doc.lastReportedAt = new Date();
    await doc.save();
    const data = presentAmbulatory(doc);
    req.app.get('io')?.emit('ambulatory:updated', { id: data.id, openNow: data.openNow, activeGuards: data.activeGuards });
    res.json({ ok: true, data });
  },
);

/** PUT /api/ambulatories/:id/stock — actualiza existencias. Emite `supply:updated` por insumo. */
router.put(
  '/:id/stock',
  requireAuth,
  requireRole('admin', 'coordinador_ambulatorio'),
  byId,
  requireOwnAmbulatory,
  validate(UpsertStockSchema),
  async (req, res) => {
    const ambulatoryId = req.valid.params.id;
    if (!(await Ambulatory.exists({ _id: ambulatoryId }))) throw notFound('El centro de salud');
    const { items } = req.valid.body;
    const known = await Supply.find({ _id: { $in: items.map((i) => i.supplyId) } }).lean();
    if (known.length !== new Set(items.map((i) => i.supplyId)).size) {
      throw badRequest('Uno o más insumos no existen en el catálogo.', {
        suggestion: 'Consulta GET /api/ambulatories/supplies para ver los insumos válidos.',
      });
    }

    const io = req.app.get('io');
    for (const item of items) {
      let stock = await SupplyStock.findOne({ ambulatoryId, supplyId: item.supplyId });
      if (!stock) stock = new SupplyStock({ ambulatoryId, supplyId: item.supplyId });
      stock.quantity = item.quantity;
      if (item.lowStockThreshold !== undefined) stock.lowStockThreshold = item.lowStockThreshold;
      stock.expiresAt = item.expiresAt;
      stock.reportedAt = new Date();
      stock.reportedBy = req.user.id;
      await stock.save();
      io?.emit('supply:updated', {
        ambulatoryId,
        supplyId: item.supplyId,
        stockState: stock.stockState,
        quantity: stock.quantity,
        reportedAt: stock.reportedAt,
      });
    }
    await Ambulatory.updateOne({ _id: ambulatoryId }, { lastReportedAt: new Date(), updatedBy: req.user.id });
    res.json({ ok: true, data: await stockOfCenter(ambulatoryId) });
  },
);

export default router;
