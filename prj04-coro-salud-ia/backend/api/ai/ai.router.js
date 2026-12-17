import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Router } from 'express';
import { z } from 'zod';
import { dispatch } from './dispatch.service.js';
import { DispatchInputSchema } from './ai.schema.js';
import { PROTOCOL_CATEGORIES, ProtocolDocument } from './protocol.model.js';
import { indexProtocol, retireProtocol, retrieve } from './rag/protocols.service.js';
import { DISCLAIMER, PROHIBITED_PATTERNS, REFERENCE_HOSPITAL, emergencyContacts } from './config/ethics.js';
import { RED_FLAGS, RED_FLAGS_VERSION } from './config/red-flags.js';
import { radarRule } from '../epidemic-alerts/radar.service.js';
import { requireAuth, requireRole } from '../../middlewares/auth.js';
import { dispatchLimiter } from '../../middlewares/rateLimits.js';
import { IdParamsSchema, validate, zodDetails } from '../../helpers/validate.js';
import { badRequest, notFound } from '../../helpers/errors.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const DOCUMENTS_DIR = path.resolve(here, '../../uploads/documents');

const ProtocolMetaSchema = z.object({
  title: z.string().trim().min(3).max(200),
  source: z.string().trim().min(2, 'Indica la fuente oficial (p. ej. MPPS)').max(120),
  category: z.enum(PROTOCOL_CATEGORIES),
  version: z.string().trim().max(40).optional(),
  publishedAt: z.coerce.date().optional(),
});
const ProtocolJsonSchema = ProtocolMetaSchema.extend({
  text: z.string().trim().min(100, 'El protocolo debe tener al menos 100 caracteres').max(500_000),
});

const SearchSchema = z.object({
  q: z.string().trim().min(2).max(500),
  category: z.enum(PROTOCOL_CATEGORIES).optional(),
});

const STAFF = ['epidemiologo', 'admin'];
const router = Router();

/** POST /api/ai/dispatch — orientador sanitario (público, anónimo). */
router.post('/dispatch', dispatchLimiter, validate(DispatchInputSchema), async (req, res) => {
  const data = await dispatch(req.valid.body, { io: req.app.get('io') });
  res.json({ ok: true, data });
});

/** GET /api/ai/safety — reglas de seguridad clínica vigentes (transparencia pública). */
router.get('/safety', (_req, res) => {
  res.json({
    ok: true,
    data: {
      disclaimer: DISCLAIMER,
      referralHospital: REFERENCE_HOSPITAL,
      emergencyContacts: emergencyContacts(),
      redFlagsVersion: RED_FLAGS_VERSION,
      redFlags: RED_FLAGS.map((f) => ({ id: f.id, label: f.label })),
      prohibitedOutputs: PROHIBITED_PATTERNS.map((p) => ({ id: p.id, label: p.label })),
      radar: radarRule(),
    },
  });
});

/** GET /api/ai/protocols — protocolos indexados. */
router.get('/protocols', async (_req, res) => {
  const docs = await ProtocolDocument.find({ status: true }).sort({ category: 1, title: 1 }).lean();
  res.json({
    ok: true,
    data: docs.map((d) => ({
      id: String(d._id),
      title: d.title,
      source: d.source,
      category: d.category,
      version: d.version,
      documentState: d.documentState,
      chunkCount: d.chunkCount,
      isDemo: d.isDemo,
      createdAt: d.createdAt,
    })),
  });
});

/** GET /api/ai/protocols/search?q= — búsqueda semántica directa (depuración del RAG). */
router.get('/protocols/search', validate(SearchSchema, 'query'), async (req, res) => {
  const { q, category } = req.valid.query;
  const hits = await retrieve(q, { categories: category ? [category] : undefined, minScore: 0 });
  res.json({ ok: true, data: hits.map(({ chunkId, title, source, category: cat, similarity, coverage, score, text }) => ({ chunkId, title, source, category: cat, score, coverage, similarity: Math.round(similarity * 1000) / 1000, text })) });
});

/**
 * POST /api/ai/protocols — indexa un protocolo.
 * JSON { title, source, category, version?, text } o multipart con campo `file` (.txt / .md) + metadatos.
 */
router.post('/protocols', requireAuth, requireRole(...STAFF), async (req, res) => {
  let payload;
  let filePath;
  const file = req.files?.file;
  if (file) {
    const ext = path.extname(file.name).toLowerCase();
    if (!['.txt', '.md'].includes(ext)) {
      throw badRequest('Por ahora solo se aceptan protocolos en texto (.txt o .md).', {
        suggestion: 'Convierte el PDF a texto antes de subirlo. La lectura directa de PDF está pendiente.',
      });
    }
    const meta = ProtocolMetaSchema.safeParse(req.body);
    if (!meta.success) throw badRequest('Faltan datos del protocolo.', { details: zodDetails(meta.error) });
    const text = await fs.readFile(file.tempFilePath, 'utf8');
    payload = ProtocolJsonSchema.safeParse({ ...meta.data, text });
    await fs.mkdir(DOCUMENTS_DIR, { recursive: true });
    filePath = path.join(DOCUMENTS_DIR, `${Date.now()}-${path.basename(file.name).replace(/[^\w.-]/g, '_')}`);
    await file.mv(filePath);
  } else {
    payload = ProtocolJsonSchema.safeParse(req.body);
  }
  if (!payload.success) throw badRequest('El protocolo no es válido.', { details: zodDetails(payload.error) });

  const doc = await indexProtocol({ ...payload.data, uploadedBy: req.user.id, filePath });
  res.status(201).json({ ok: true, data: { id: String(doc._id), title: doc.title, documentState: doc.documentState, chunkCount: doc.chunkCount } });
});

/** DELETE /api/ai/protocols/:id — retira un protocolo del RAG (se conserva para auditoría). */
router.delete('/protocols/:id', requireAuth, requireRole(...STAFF), validate(IdParamsSchema, 'params'), async (req, res) => {
  const doc = await retireProtocol(req.valid.params.id);
  if (!doc) throw notFound('El protocolo');
  res.json({ ok: true, data: { id: String(doc._id), documentState: doc.documentState, status: doc.status } });
});

export default router;
