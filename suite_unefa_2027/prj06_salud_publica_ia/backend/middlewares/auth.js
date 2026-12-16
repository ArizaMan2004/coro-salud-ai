import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { forbidden, unauthorized } from '../helpers/errors.js';

export const ROLES = Object.freeze(['coordinador_ambulatorio', 'epidemiologo', 'admin']);

export const signToken = (user) =>
  jwt.sign(
    { sub: String(user._id), role: user.role, ambulatoryId: user.ambulatoryId ? String(user.ambulatoryId) : null },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN },
  );

/** Exige un JWT válido en Authorization: Bearer <token>. Deja el usuario en req.user. */
export function requireAuth(req, _res, next) {
  const header = req.headers.authorization ?? '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) return next(unauthorized());
  try {
    const payload = jwt.verify(token, env.JWT_SECRET);
    req.user = { id: payload.sub, role: payload.role, ambulatoryId: payload.ambulatoryId };
    return next();
  } catch (err) {
    const expired = err?.name === 'TokenExpiredError';
    return next(unauthorized(expired ? 'Tu sesión expiró.' : 'La sesión no es válida.'));
  }
}

/** Autenticación opcional: si hay token válido llena req.user, si no sigue como anónimo. */
export function optionalAuth(req, res, next) {
  if (!req.headers.authorization) return next();
  // Un token inválido no bloquea a un ciudadano anónimo: simplemente se ignora.
  return requireAuth(req, res, () => next());
}

/** Exige uno de los roles indicados. Usar después de requireAuth. */
export const requireRole = (...roles) => (req, _res, next) => {
  if (!req.user) return next(unauthorized());
  if (!roles.includes(req.user.role)) return next(forbidden());
  return next();
};

/**
 * Un coordinador solo puede modificar su propio centro; admin puede todos.
 * Espera el id del centro en req.params.id.
 */
export function requireOwnAmbulatory(req, _res, next) {
  if (req.user?.role === 'admin') return next();
  if (req.user?.role === 'coordinador_ambulatorio' && req.user.ambulatoryId === req.params.id) return next();
  return next(forbidden('Solo puedes actualizar los datos del centro que tienes asignado.'));
}
