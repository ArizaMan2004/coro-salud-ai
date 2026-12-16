import mongoose from 'mongoose';
import { env } from '../config/env.js';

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
    target = memoryServer.getUri('db_coro_salud_ia');
    console.log('[db] MongoDB en memoria iniciado (los datos no se guardan al apagar).');
  }

  mongoose.set('strictQuery', true);
  await mongoose.connect(target, { serverSelectionTimeoutMS: 8000 });
  // Crea los índices declarados (2dsphere, únicos, TTL) antes de atender peticiones.
  await Promise.all(Object.values(mongoose.models).map((m) => m.syncIndexes()));
  console.log(`[db] Conectado a ${memory ? 'MongoDB en memoria' : target.replace(/\/\/.*@/, '//***@')}`);
  return mongoose.connection;
}

export async function disconnectDatabase() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}
