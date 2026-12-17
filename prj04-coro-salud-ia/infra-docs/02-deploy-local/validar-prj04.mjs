#!/usr/bin/env node
/**
 * validar-prj04.mjs — verificación local de prj04-coro-salud-ia.
 * Replica las comprobaciones de suite-unefa-2027/scripts/validar-puertos.mjs para este
 * proyecto y agrega las políticas de la guía de la Semana 7:
 *   - archivos de la estructura oficial;
 *   - PORT=18504 en backend/.env.example y base db_prj04_coro_salud;
 *   - backend/.gitignore bloquea .env y no hay .env versionable fuera de backend/;
 *   - modelos con status Boolean + timestamps y sin borrado físico;
 *   - frontend con environment y modo oscuro por defecto; paquete Kotlin oficial.
 * Uso: node infra-docs/02-deploy-local/validar-prj04.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const PORT = 18504;
const DB = 'db_prj04_coro_salud';
const errors = [];
const warnings = [];
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
const exists = (rel) => fs.existsSync(path.join(root, rel));

// 1) Estructura oficial (misma lista que validar-puertos.mjs)
for (const required of [
  'AGENTS.md', 'MEMORY.md', 'opencode.json', '.gitignore',
  'memory/backend.md', 'memory/frontend.md', 'memory/mobile.md',
  '.opencode/plugins/project-guard.ts',
  'infra-docs/README.md', 'infra-docs/01-servidor/nginx-pm2/nginx.conf',
  'infra-docs/01-servidor/nginx-pm2/ecosystem.config.cjs', 'infra-docs/02-deploy-local/README.md',
  'backend/app.js', 'backend/bin/server.js', 'backend/api/index.js', 'backend/config/env.js',
  'backend/databases/mongoDb/connection.js', 'backend/middlewares/error.js',
  'backend/package.json', 'backend/.env.example', 'backend/uploads/.keep',
]) {
  if (!exists(required)) errors.push(`falta ${required}`);
}

// 2) Puerto y base
if (exists('backend/.env.example')) {
  const lines = read('backend/.env.example').split(/\r?\n/);
  const port = Number((lines.find((l) => l.startsWith('PORT=')) || '').split('=')[1]);
  if (port !== PORT) errors.push(`backend/.env.example: PORT=${port} (debe ser ${PORT})`);
  if (!lines.some((l) => l.startsWith('MONGO_URI=') && l.includes(DB))) errors.push(`backend/.env.example: MONGO_URI no usa ${DB}`);
}
if (exists('backend/databases/mongoDb/connection.js') && !read('backend/databases/mongoDb/connection.js').includes(DB)) {
  errors.push(`connection.js no fija dbName ${DB}`);
}
for (const rel of ['backend/ecosystem.config.cjs', 'infra-docs/01-servidor/nginx-pm2/ecosystem.config.cjs', 'infra-docs/01-servidor/nginx-pm2/nginx.conf']) {
  if (exists(rel) && !read(rel).includes(String(PORT))) errors.push(`${rel} no menciona el puerto ${PORT}`);
}

// 3) Secretos
if (exists('backend/.gitignore') && !read('backend/.gitignore').includes('.env')) errors.push('backend/.gitignore no bloquea .env');
if (exists('.env')) errors.push('existe un .env real en la raíz del proyecto');
if (!exists('backend/.env')) warnings.push('falta backend/.env local (copiar de .env.example)');

// 4) Modelos: status Boolean + timestamps, sin borrado físico
const walk = (dir, out = []) => {
  for (const e of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) {
    if (['node_modules', 'public', 'uploads', 'logs', 'build', '.gradle'].includes(e.name)) continue;
    const rel = path.posix.join(dir, e.name);
    if (e.isDirectory()) walk(rel, out);
    else out.push(rel);
  }
  return out;
};
const backendJs = walk('backend').filter((f) => f.endsWith('.js') && !f.startsWith('backend/tests/'));
for (const file of backendJs.filter((f) => /\.models?\.js$/.test(f))) {
  const src = read(file);
  const schemas = (src.match(/new mongoose\.Schema\(/g) || []).length;
  const withStatus = (src.match(/status: \{ type: Boolean, default: true/g) || []).length;
  const withTimestamps = (src.match(/timestamps: true/g) || []).length;
  const subdocs = (src.match(/\{ _id: false \}/g) || []).length; // subdocumentos embebidos
  if (withStatus < schemas - subdocs) errors.push(`${file}: hay esquemas sin status Boolean`);
  if (withTimestamps < schemas - subdocs) errors.push(`${file}: hay esquemas sin timestamps`);
  if (/expires:/.test(src)) errors.push(`${file}: índice TTL (borrado físico)`);
}
for (const file of backendJs) {
  if (/\b(deleteOne|deleteMany|findByIdAndDelete|findOneAndDelete)\s*\(/.test(read(file))) errors.push(`${file}: borrado físico`);
}

// 5) Frontend y móvil
if (!exists('frontend/src/environments/environment.ts')) errors.push('frontend sin src/environments/environment.ts');
if (exists('frontend/src/index.html') && !/data-theme="dark"/.test(read('frontend/src/index.html'))) errors.push('frontend: el modo oscuro no es el predeterminado');
if (exists('mobile/app/build.gradle.kts') && !read('mobile/app/build.gradle.kts').includes('applicationId = "ve.edu.unefa.corosaludia"')) {
  errors.push('mobile: applicationId distinto de ve.edu.unefa.corosaludia');
}

console.log(`\nprj04-coro-salud-ia · puerto ${PORT} · ${DB}\n`);
if (warnings.length) {
  console.log('Advertencias:');
  for (const w of warnings) console.log('  !', w);
}
if (errors.length) {
  console.log('Errores:');
  for (const e of errors) console.log('  ✗', e);
  process.exit(1);
}
console.log('✔ Estructura, puerto, base, secretos, esquemas, frontend y móvil conformes.\n');
