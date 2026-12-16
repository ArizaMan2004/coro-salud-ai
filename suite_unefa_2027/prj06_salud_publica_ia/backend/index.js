import WebServer from './bin/server.js';

const memoryDb = process.argv.includes('--memory-db') || undefined;
const server = new WebServer({ memoryDb });

try {
  await server.listen();
  if (memoryDb) {
    // Con base en memoria se cargan datos de demostración para poder probar de inmediato.
    const { seed } = await import('./seeders/seed.js');
    await seed({ silent: false });
  }
} catch (err) {
  console.error('[server] No se pudo iniciar:', err?.message ?? err);
  process.exit(1);
}

const shutdown = async (signal) => {
  console.log(`[server] ${signal} recibido, cerrando...`);
  await server.close().catch(() => {});
  process.exit(0);
};
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
