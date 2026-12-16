import mongoose from 'mongoose';
import { AppError } from '../helpers/errors.js';
import { env } from '../config/env.js';

/** Ruta inexistente bajo /api. */
export function apiNotFound(req, _res, next) {
  next(
    new AppError(404, 'RUTA_NO_ENCONTRADA', `La ruta ${req.method} ${req.originalUrl} no existe.`, {
      suggestion: 'Revisa la documentación de la API en context/api_contracts.md.',
    }),
  );
}

/**
 * Manejador global: toda falla sale como JSON legible
 * { ok:false, error:{ code, message, suggestion, details? } }.
 * Nunca se filtran stack traces ni mensajes internos al cliente.
 */
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, _next) {
  let appError = err;

  if (!(err instanceof AppError)) {
    if (err instanceof mongoose.Error.ValidationError) {
      appError = new AppError(400, 'DATOS_INVALIDOS', 'Algunos datos no cumplen las reglas del sistema.', {
        suggestion: 'Revisa los campos marcados.',
        details: Object.values(err.errors).map((e) => ({ field: e.path, message: e.message })),
      });
    } else if (err instanceof mongoose.Error.CastError) {
      appError = new AppError(400, 'IDENTIFICADOR_INVALIDO', 'El identificador enviado no es válido.');
    } else if (err?.code === 11000) {
      appError = new AppError(409, 'DUPLICADO', 'Ya existe un registro con esos datos.', {
        suggestion: 'Usa un valor distinto o edita el registro existente.',
        details: Object.keys(err.keyValue ?? {}).map((field) => ({ field, message: 'Valor repetido' })),
      });
    } else if (err?.type === 'entity.parse.failed') {
      appError = new AppError(400, 'JSON_INVALIDO', 'El cuerpo de la petición no es un JSON válido.');
    } else if (err?.type === 'entity.too.large') {
      appError = new AppError(413, 'CONTENIDO_MUY_GRANDE', 'El contenido enviado es demasiado grande.');
    } else {
      console.error(`[error] ${req.method} ${req.originalUrl}`, err);
      appError = new AppError(500, 'ERROR_INTERNO', 'Ocurrió un problema inesperado en el servidor.', {
        suggestion: 'Intenta de nuevo en unos minutos. Si persiste, avisa al equipo técnico.',
      });
    }
  }

  const body = {
    ok: false,
    error: {
      code: appError.code,
      message: appError.message,
      ...(appError.suggestion && { suggestion: appError.suggestion }),
      ...(appError.details && { details: appError.details }),
    },
  };
  if (env.NODE_ENV === 'development' && appError.status >= 500 && err?.message) body.error.debug = err.message;
  res.status(appError.status).json(body);
}
