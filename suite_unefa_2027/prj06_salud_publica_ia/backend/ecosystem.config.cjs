/**
 * PM2 setup for Coro Salud.
 * The API lives in ./api (NestJS over Express 5) and serves the Angular SPA
 * compiled into ../public. Run from this folder:
 *   pm2 start ecosystem.config.cjs --env production
 */
module.exports = {
  apps: [{
    name: 'coro-salud-api',
    cwd: __dirname + '/api',
    script: 'dist/main.js',
    instances: 1,
    exec_mode: 'fork',
    autorestart: true,
    max_memory_restart: '512M',
    env: { NODE_ENV: 'development', API_PORT: 3001 },
    env_production: { NODE_ENV: 'production', API_PORT: process.env.API_PORT || 18519 },
  }],
};
