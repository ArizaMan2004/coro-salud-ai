import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Router } from 'express';
import { requireAuth, requireRole } from '../../middlewares/auth.js';
import { badRequest } from '../../helpers/errors.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const IMAGES_DIR = path.resolve(here, '../../uploads/images');

/** Tipos permitidos y tamaño máximo (política de seguridad: tipo y tamaño controlados). */
const ALLOWED = new Map([
  ['image/jpeg', '.jpg'],
  ['image/png', '.png'],
  ['image/webp', '.webp'],
]);
const MAX_BYTES = 2 * 1024 * 1024;

export const uploadRouter = Router();
uploadRouter.use(requireAuth, requireRole('coordinador_ambulatorio', 'admin'));

/** POST /api/uploads — imagen (fachada de un centro, afiche de jornada). Campo multipart `file`. */
uploadRouter.post('/', async (req, res) => {
  const file = req.files?.file;
  if (!file || Array.isArray(file)) throw badRequest('Adjunta una sola imagen en el campo "file".');
  const ext = ALLOWED.get(file.mimetype);
  if (!ext) throw badRequest('Solo se aceptan imágenes JPG, PNG o WEBP.');
  if (file.size > MAX_BYTES) throw badRequest('La imagen supera el máximo de 2 MB.');
  await fs.mkdir(IMAGES_DIR, { recursive: true });
  const name = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}${ext}`;
  await file.mv(path.join(IMAGES_DIR, name));
  res.status(201).json({ ok: true, data: { url: `/uploads/images/${name}`, size: file.size, mimetype: file.mimetype } });
});

/** GET /api/uploads — últimas imágenes subidas. */
uploadRouter.get('/', async (_req, res) => {
  const files = await fs.readdir(IMAGES_DIR).catch(() => []);
  res.json({ ok: true, data: files.filter((f) => !f.startsWith('.')).slice(-50).map((f) => ({ url: `/uploads/images/${f}` })) });
});
