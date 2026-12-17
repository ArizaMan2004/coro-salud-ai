/**
 * Configuración de desarrollo (`ng serve` en 4200). proxy.conf.json reenvía /api y
 * /socket.io al backend local en http://localhost:18504.
 */
export const environment = {
  production: false,
  apiUrl: '/api',
  socketUrl: '',
  socketPath: '/socket.io',
};
