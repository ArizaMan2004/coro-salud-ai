/**
 * Carga inicial del dominio en db_prj04_coro_salud (idempotente):
 * centros, guardias, insumos, protocolos RAG, comités, jornadas y administrador.
 *   npm run seed
 */
import { connectDatabase, disconnectDatabase } from '../databases/mongoDb/connection.js';
import { seed } from './seed.js';

try {
  await connectDatabase();
  await seed({ silent: false });
} catch (error) {
  console.error('[seed] Falló:', error?.message ?? error);
  process.exitCode = 1;
} finally {
  await disconnectDatabase();
}
