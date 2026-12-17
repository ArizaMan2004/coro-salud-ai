/**
 * Punto de entrada de prj04-coro-salud-ia (puerto 18504 · db_prj04_coro_salud).
 *   npm run dev          → MongoDB local/Atlas según MONGO_URI
 *   npm run dev:memory   → MongoDB en memoria con datos de demostración
 */
import WebServer from './bin/server.js';

const memoryDb = process.argv.includes('--memory-db') || undefined;
const server = new WebServer({ memoryDb });

try {
  await server.listen();
  if (memoryDb) {
    const { seed } = await import('./seed/seed.js');
    await seed({ silent: false });
  }
} catch (error) {
  console.error('[fatal] No se pudo arrancar:', error?.message ?? error);
  process.exit(1);
}

const shutdown = async (signal) => {
  console.log(`[server] ${signal} recibido, cerrando...`);
  await server.close().catch(() => {});
  process.exit(0);
};
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
