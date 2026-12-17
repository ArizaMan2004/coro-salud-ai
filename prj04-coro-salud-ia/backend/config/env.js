import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

const here = path.dirname(fileURLToPath(import.meta.url));
// ENV_FILE permite elegir otro archivo (p. ej. .env.prod en el servidor); por defecto backend/.env.
const envFile = process.env.ENV_FILE ? path.resolve(process.env.ENV_FILE) : path.resolve(here, '../.env');

// Carga .env si existe (Node 26 trae process.loadEnvFile, sin dependencias extra).
// Las variables ya definidas en el entorno (p. ej. en pruebas) tienen prioridad.
if (fs.existsSync(envFile) && process.env.NODE_ENV !== 'test') {
  process.loadEnvFile(envFile);
}

const bool = z
  .union([z.boolean(), z.string()])
  .transform((v) => v === true || v === 'true' || v === '1');

const EnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  APP_NAME: z.string().default('coro-salud-ia'),
  // Puerto y base asignados en suite-unefa-2027/MEMORY.md: no se cambian sin autorización del docente.
  PORT: z.coerce.number().int().min(18501).max(18520).default(18504),
  MONGO_URI: z.string().default('mongodb://127.0.0.1:27017/db_prj04_coro_salud'),
  USE_MEMORY_DB: bool.default(false),

  JWT_SECRET: z.string().min(16, 'JWT_SECRET debe tener al menos 16 caracteres'),
  JWT_EXPIRES_IN: z.string().default('8h'),
  BCRYPT_ROUNDS: z.coerce.number().int().min(8).max(15).default(10),

  CORS_ORIGIN: z.string().default('http://localhost:18504,http://localhost:4200'),

  // IA: 'local' funciona sin internet ni claves; 'anthropic' usa Claude (la clave vive solo en el backend).
  AI_PROVIDER: z.enum(['local', 'anthropic']).default('local'),
  AI_MODEL: z.string().default('claude-opus-5-5'),
  AI_API_KEY: z.string().optional(),
  AI_TIMEOUT_MS: z.coerce.number().int().positive().default(30000),
  AI_MAX_RETRIES: z.coerce.number().int().min(0).max(2).default(2),

  EMBEDDING_PROVIDER: z.enum(['local']).default('local'),
  EMBEDDING_DIM: z.coerce.number().int().min(64).max(4096).default(512),

  RAG_TOP_K: z.coerce.number().int().min(1).max(20).default(5),
  // Umbral oficial de la cátedra: por debajo de 0,75 se responde "Sin datos verificados".
  RAG_MIN_SCORE: z.coerce.number().min(0).max(1).default(0.75),

  RADAR_MIN_REPORTS: z.coerce.number().int().min(2).default(5),
  RADAR_MIN_SIMILARITY: z.coerce.number().min(0).max(1).default(0.82),
  RADAR_RADIUS_METERS: z.coerce.number().int().positive().default(500),
  RADAR_WINDOW_HOURS: z.coerce.number().int().positive().default(24),

  // Conector de avisos (MCP / canales externos). "simulado": registra sin enviar.
  NOTIFY_DELIVERY: z.enum(['simulado', 'real']).default('simulado'),
  PUBLIC_BASE_URL: z.string().url().default('https://coro-salud-ia.atd-latam.com'),
  TELEGRAM_BOT_TOKEN: z.string().min(20).optional(),
  SMTP_URL: z.string().optional(),
  SMTP_FROM: z.string().default('Coro Salud Pública IA <avisos@coro-salud-ia.atd-latam.com>'),
  WEBHOOK_SECRET: z.string().min(16).optional(),
  NOTIFY_TIMEOUT_MS: z.coerce.number().int().positive().default(8000),

  SEED_ADMIN_EMAIL: z.string().email().default('admin@coro-salud.local'),
  SEED_ADMIN_PASSWORD: z.string().min(8).optional(),
});

// En pruebas y en desarrollo sin .env se usa un secreto temporal (los tokens no sobreviven reinicios).
// En producción JWT_SECRET es obligatorio.
let generatedSecret = false;
const defaultsForTest = {};
if (!process.env.JWT_SECRET && process.env.NODE_ENV !== 'production') {
  defaultsForTest.JWT_SECRET = process.env.NODE_ENV === 'test' ? 'test-secret-coro-salud-ia-1234' : crypto.randomBytes(32).toString('hex');
  generatedSecret = process.env.NODE_ENV !== 'test';
}

// Variables vacías en .env (p. ej. `SEED_ADMIN_PASSWORD=`) cuentan como no definidas.
const definedEnv = Object.fromEntries(Object.entries(process.env).filter(([, v]) => v !== ''));
const parsed = EnvSchema.safeParse({ ...defaultsForTest, ...definedEnv });

if (!parsed.success) {
  const detail = parsed.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`).join('\n');
  console.error(`\n[config] Variables de entorno inválidas:\n${detail}\n\nRevisa tu archivo .env (usa .env.example como guía).\n`);
  process.exit(1);
}

if (generatedSecret) console.warn('[config] JWT_SECRET no definido: usando un secreto temporal de desarrollo. Define JWT_SECRET en .env.');

export const env = parsed.data;
