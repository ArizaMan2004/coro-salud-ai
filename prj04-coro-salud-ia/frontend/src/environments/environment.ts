/**
 * Configuración de producción. El frontend se sirve desde el mismo backend
 * (prj04-coro-salud-ia, puerto 18504 detrás de Nginx), por eso las rutas son relativas.
 */
export const environment = {
  production: true,
  /** Base de la API REST. */
  apiUrl: '/api',
  /** Servidor de Socket.IO ('' = mismo origen). */
  socketUrl: '',
  socketPath: '/socket.io',
};
