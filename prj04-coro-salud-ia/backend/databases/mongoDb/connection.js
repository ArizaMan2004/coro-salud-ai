import mongoose from 'mongoose';
import { env } from '../../config/env.js';

/** Base asignada en suite-unefa-2027/MEMORY.md (no se cambia sin autorización del docente). */
export const DB_NAME = 'db_prj04_coro_salud';

let memoryServer = null;

/**
 * Conecta a MongoDB. Con USE_MEMORY_DB=true (o --memory-db) levanta un MongoDB
 * temporal en memoria: útil para desarrollo sin MongoDB instalado y para pruebas.
 * Los datos en memoria se pierden al apagar el servidor.
 */
export async function connectDatabase({ memory = env.USE_MEMORY_DB, uri = env.MONGO_URI } = {}) {
  let target = uri;
  if (memory) {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    target = memoryServer.getUri(DB_NAME);
    console.log('[db] MongoDB en memoria iniciado (los datos no se guardan al apagar).');
  }

  mongoose.set('strictQuery', true);
  await mongoose.connect(target, { dbName: DB_NAME, serverSelectionTimeoutMS: 8000 });
  // Crea los índices declarados (2dsphere, únicos, TTL) antes de atender peticiones.
  await Promise.all(Object.values(mongoose.models).map((m) => m.syncIndexes()));
  console.log(`[db] ${DB_NAME} conectado${memory ? ' (MongoDB en memoria)' : ''}`);
  return mongoose.connection;
}

export async function disconnectDatabase() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}
