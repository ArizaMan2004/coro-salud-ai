import { rateLimit } from 'express-rate-limit';
import { AppError } from '../helpers/errors.js';
import { env } from '../config/env.js';

const build = (windowMs, limit, message) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    skip: () => env.NODE_ENV === 'test',
    handler: (_req, _res, next) =>
      next(new AppError(429, 'DEMASIADAS_PETICIONES', message, { suggestion: 'Espera un momento antes de volver a intentar.' })),
  });

/** Límite general para toda la API. */
export const apiLimiter = build(15 * 60 * 1000, 600, 'Has hecho demasiadas consultas en poco tiempo.');

/** Orientador sanitario (consume IA). */
export const dispatchLimiter = build(60 * 1000, 20, 'Estás enviando mensajes muy rápido al orientador.');

/** Reportes comunitarios (evita inundar el radar con reportes falsos). */
export const reportLimiter = build(60 * 60 * 1000, 10, 'Ya enviaste varios reportes en la última hora.');

/** Inicio de sesión (fuerza bruta). */
export const loginLimiter = build(15 * 60 * 1000, 10, 'Demasiados intentos de inicio de sesión.');
