import express from 'express';
import http from 'node:http';
import os from 'node:os';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Server as SocketIOServer } from 'socket.io';
import cors from 'cors';
import helmet from 'helmet';
import fileUpload from 'express-fileupload';

import { env } from '../config/env.js';
import { connectDatabase, disconnectDatabase } from '../databases/mongoDb/connection.js';
import { apiLimiter } from '../middlewares/rateLimits.js';
import { errorHandler } from '../middlewares/error.js';
import { apiRouter } from '../api/index.js';
import { startRetentionJob } from '../cronjobs/retention.cron.js';

const here = path.dirname(fileURLToPath(import.meta.url));

/** Clase plantilla WebServer (AGENTS.md §4.B) adaptada a Coro Salud Pública IA. */
class WebServer {
  constructor({ memoryDb = env.USE_MEMORY_DB } = {}) {
    this.memoryDb = memoryDb;
    this.app = express();
    this.server = http.createServer(this.app);
    const origins = env.CORS_ORIGIN.split(',').map((o) => o.trim()).filter(Boolean);
    this.corsOptions = { origin: env.NODE_ENV === 'production' ? origins : true, credentials: true };
    this.io = new SocketIOServer(this.server, { cors: this.corsOptions, path: '/socket.io' });

    this.app.set('io', this.io);
    this.app.set('trust proxy', 1);

    this.middlewares();
    this.routes();
    this.publics();
    this.sockets();
    this.app.use(errorHandler);
  }

  async database() {
    await connectDatabase({ memory: this.memoryDb });
  }

  middlewares() {
    this.app.disable('x-powered-by');
    this.app.use(helmet({ contentSecurityPolicy: false }));
    this.app.use(cors(this.corsOptions));
    this.app.use(express.json({ limit: '10mb' }));
    this.app.use(express.urlencoded({ extended: true, limit: '10mb' }));
    this.app.use(
      fileUpload({
        useTempFiles: true,
        tempFileDir: path.join(os.tmpdir(), 'coro-salud-uploads'),
        createParentPath: true,
        limits: { fileSize: 10 * 1024 * 1024 },
        abortOnLimit: true,
      }),
    );
  }

  routes() {
    this.app.use('/api', apiLimiter);
    // Enrutador central (api/index.js): health, auth, users, uploads y módulos del dominio.
    this.app.use('/api', apiRouter);
  }

  publics() {
    const publicPath = path.join(here, '../public');
    const uploadsPath = path.join(here, '../uploads');
    // Solo se publican imágenes y APKs; los documentos (protocolos) no son públicos.
    this.app.use('/uploads/images', express.static(path.join(uploadsPath, 'images')));
    this.app.use('/uploads/apks', express.static(path.join(uploadsPath, 'apks')));
    this.app.use(express.static(publicPath));
    this.app.get('/*path', (_req, res, next) => {
      const index = path.resolve(publicPath, 'index.html');
      if (!fs.existsSync(index)) return next();
      return res.sendFile(index);
    });
  }

  sockets() {
    this.io.on('connection', (socket) => {
      socket.emit('server:hello', { service: env.APP_NAME, timestamp: new Date().toISOString() });
    });
    // Namespace heredado del frontend/móvil anteriores.
    this.io.of('/radar').on('connection', (socket) => {
      socket.emit('radar-status', { connected: true, clients: this.io.of('/radar').sockets.size, timestamp: new Date().toISOString() });
    });
  }

  async listen(port = env.PORT) {
    await this.database();
    await new Promise((resolve) => this.server.listen(port, resolve));
    this.retentionTimer = startRetentionJob();
    console.log(`[server] prj04-coro-salud-ia escuchando en http://localhost:${this.server.address().port}`);
    return this.server;
  }

  async close() {
    clearInterval(this.retentionTimer);
    await new Promise((resolve) => this.io.close(() => resolve()));
    if (this.server.listening) await new Promise((resolve) => this.server.close(() => resolve()));
    await disconnectDatabase();
  }
}

export default WebServer;
