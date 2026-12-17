import { z } from 'zod';
import { badRequest } from './errors.js';

/** Convierte issues de Zod en detalle legible por campo. */
export const zodDetails = (error) =>
  error.issues.map((i) => ({ field: i.path.join('.') || '(general)', message: i.message }));

/**
 * Aduana Zod para Express: valida req[source] y deja el resultado limpio en req.valid[source].
 * Uso: router.get('/', validate(QuerySchema, 'query'), handler)
 */
export const validate = (schema, source = 'body') => (req, _res, next) => {
  const result = schema.safeParse(req[source] ?? {});
  if (!result.success) {
    return next(
      badRequest('Algunos datos enviados no son válidos.', {
        suggestion: 'Revisa los campos marcados y vuelve a intentarlo.',
        details: zodDetails(result.error),
      }),
    );
  }
  req.valid = { ...(req.valid ?? {}), [source]: result.data };
  return next();
};

export const ObjectIdSchema = z.string().regex(/^[a-f\d]{24}$/i, 'Identificador inválido');
export const IdParamsSchema = z.object({ id: ObjectIdSchema });
