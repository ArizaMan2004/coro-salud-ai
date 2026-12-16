import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

const here = path.dirname(fileURLToPath(import.meta.url));
const envFile = path.resolve(here, '../.env');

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
  PORT: z.coerce.number().int().positive().default(18519),
  MONGO_URI: z.string().default('mongodb://127.0.0.1:27017/db_coro_salud_ia'),
  USE_MEMORY_DB: bool.default(false),

  JWT_SECRET: z.string().min(16, 'JWT_SECRET debe tener al menos 16 caracteres'),
  JWT_EXPIRES_IN: z.string().default('8h'),
  BCRYPT_ROUNDS: z.coerce.number().int().min(8).max(15).default(10),

  CORS_ORIGINS: z.string().default('http://localhost:4200'),

  LLM_PROVIDER: z.enum(['local', 'anthropic']).default('local'),
  ANTHROPIC_MODEL: z.string().default('claude-opus-5-5'),
  LLM_TIMEOUT_MS: z.coerce.number().int().positive().default(20000),

  EMBEDDING_PROVIDER: z.enum(['local']).default('local'),
  EMBEDDING_DIM: z.coerce.number().int().min(64).max(4096).default(512),

  RAG_TOP_K: z.coerce.number().int().min(1).max(20).default(5),
  RAG_MIN_SIMILARITY: z.coerce.number().min(0).max(1).default(0.35),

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
