/**
 * Error de aplicación con mensaje legible para el usuario final y una sugerencia
 * de qué hacer (ver AGENTS.md §7: errores envueltos en mensajes humanos).
 */
export class AppError extends Error {
  /**
   * @param {number} status   Código HTTP
   * @param {string} code     Código estable para el frontend/móvil (MAYÚSCULAS)
   * @param {string} message  Mensaje en español para mostrar al usuario
   * @param {object} [opts]
   * @param {string} [opts.suggestion] Qué puede hacer el usuario
   * @param {Array}  [opts.details]    Detalle por campo (validación)
   */
  constructor(status, code, message, { suggestion, details } = {}) {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.code = code;
    this.suggestion = suggestion;
    this.details = details;
  }
}

export const badRequest = (message, opts) => new AppError(400, 'SOLICITUD_INVALIDA', message, opts);
export const unauthorized = (message = 'Debes iniciar sesión para continuar.') =>
  new AppError(401, 'NO_AUTENTICADO', message, { suggestion: 'Inicia sesión nuevamente.' });
export const forbidden = (message = 'No tienes permisos para realizar esta acción.') =>
  new AppError(403, 'SIN_PERMISOS', message, { suggestion: 'Contacta a un administrador si crees que es un error.' });
export const notFound = (what = 'El recurso') =>
  new AppError(404, 'NO_ENCONTRADO', `${what} no existe o fue eliminado.`, {
    suggestion: 'Verifica el enlace o vuelve a la lista.',
  });
export const conflict = (message, opts) => new AppError(409, 'CONFLICTO', message, opts);
