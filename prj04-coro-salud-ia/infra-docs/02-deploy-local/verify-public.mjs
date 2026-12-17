const url = 'https://coro-salud-ia.atd-latam.com/api/health';

const response = await fetch(url);

if (!response.ok) {
  console.error('[verify] fallo', response.status, url);
  process.exit(1);
}

console.log('[verify] OK', url, await response.json());
