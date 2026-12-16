/**
 * Servidor MCP "coro-salud" probado de punta a punta: un cliente MCP real
 * (transporte en memoria) llama las herramientas, que operan la API levantada
 * con MongoDB en memoria.
 */
process.env.NODE_ENV = 'test';
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';

const { default: WebServer } = await import('../bin/server.js');
const { seed } = await import('../seeders/seed.js');
const { User } = await import('../api/users/user.model.js');
const { CoroApiClient } = await import('../microservices/mcp-connector/api-client.js');
const { createCoroMcpServer } = await import('../microservices/mcp-connector/coro-mcp.js');

let web;
let client;
let anonClient;

async function connect(api) {
  const mcp = createCoroMcpServer({ api });
  const [clientT, serverT] = InMemoryTransport.createLinkedPair();
  const c = new Client({ name: 'prueba', version: '1.0.0' });
  await Promise.all([mcp.connect(serverT), c.connect(clientT)]);
  return c;
}

const text = (r) => r.content.map((c) => c.text).join('\n');

before(async () => {
  web = new WebServer({ memoryDb: true });
  await web.listen(0);
  await seed();
  const u = new User({ fullName: 'Servicio MCP', email: 'mcp@test.local', role: 'epidemiologo' });
  await u.setPassword('ClaveSegura123');
  await u.save();
  const baseUrl = `http://127.0.0.1:${web.server.address().port}`;
  client = await connect(new CoroApiClient({ baseUrl, email: 'mcp@test.local', password: 'ClaveSegura123' }));
  anonClient = await connect(new CoroApiClient({ baseUrl }));
});

after(async () => {
  await client?.close();
  await anonClient?.close();
  await web.close();
});

test('expone las herramientas y el recurso de reglas', async () => {
  const { tools } = await client.listTools();
  const names = tools.map((t) => t.name).sort();
  assert.deepEqual(names, [
    'actualizar_alerta',
    'consultar_alertas',
    'enviar_aviso',
    'estadisticas_radar',
    'historial_avisos',
    'listar_comites',
    'listar_jornadas',
    'programar_jornada',
    'reintentar_avisos_fallidos',
    'suspender_jornada',
  ]);
  assert.equal(tools.find((t) => t.name === 'consultar_alertas').annotations.readOnlyHint, true);
  const { resources } = await client.listResources();
  assert.equal(resources[0].uri, 'coro://reglas-seguridad');
  const rules = await client.readResource({ uri: 'coro://reglas-seguridad' });
  assert.match(rules.contents[0].text, /Van Grieken/);
});

test('listar_jornadas y estadisticas_radar', async () => {
  const j = await client.callTool({ name: 'listar_jornadas', arguments: {} });
  assert.match(text(j), /control prenatal/i);
  const s = await client.callTool({ name: 'estadisticas_radar', arguments: {} });
  assert.match(text(s), /Regla: ≥5 reportes/);
});

test('programar_jornada por código de centro avisa a los comités', async () => {
  const start = new Date(Date.now() + 3 * 86400000);
  const r = await client.callTool({
    name: 'programar_jornada',
    arguments: {
      tipo: 'FUMIGACION',
      titulo: 'Fumigación preventiva contra el dengue',
      parroquias: ['SAN_ANTONIO'],
      inicio: start.toISOString(),
      fin: new Date(start.getTime() + 3 * 3600000).toISOString(),
      centro_codigo: 'san-ant',
    },
  });
  assert.equal(r.isError, undefined, text(r));
  assert.match(text(r), /Jornada programada/);
  assert.match(text(r), /simulados 1/);
  assert.equal(r.structuredContent.campaign.ambulatory.name, 'Ambulatorio Urbano Tipo II San Antonio');
});

test('programar_jornada con un centro inexistente devuelve un error legible', async () => {
  const r = await client.callTool({
    name: 'programar_jornada',
    arguments: { tipo: 'VACUNACION', titulo: 'Jornada fantasma', parroquias: ['SANTA_ANA'], inicio: '2030-01-01T08:00:00-04:00', fin: '2030-01-01T12:00:00-04:00', centro_codigo: 'NO-EXISTE' },
  });
  assert.equal(r.isError, true);
  assert.match(text(r), /Códigos disponibles/);
});

test('enviar_aviso respeta la aduana ética', async () => {
  const good = await client.callTool({
    name: 'enviar_aviso',
    arguments: { parroquias: ['LA_VELA_DE_CORO'], titulo: 'Eliminemos criaderos', mensaje: 'Este sábado revisen tanques y recipientes con agua acumulada en sus casas.' },
  });
  assert.equal(good.isError, undefined, text(good));
  assert.match(text(good), /Aviso enviado a 1 comité/);
  const bad = await client.callTool({
    name: 'enviar_aviso',
    arguments: { parroquias: ['LA_VELA_DE_CORO'], titulo: 'Fiebre en niños', mensaje: 'Denle acetaminofén 500 mg cada 6 horas a los niños.' },
  });
  assert.equal(bad.isError, true);
  assert.match(text(bad), /medicamentos, dosis ni diagnósticos/);
});

test('historial_avisos y listar_comites', async () => {
  const h = await client.callTool({ name: 'historial_avisos', arguments: { limite: 5 } });
  assert.match(text(h), /Modo de entrega: simulado/);
  const c = await client.callTool({ name: 'listar_comites', arguments: {} });
  assert.match(text(c), /Comité de Salud La Vela de Coro/);
});

test('sin credenciales, las acciones devuelven cómo configurarlas', async () => {
  const r = await anonClient.callTool({ name: 'listar_comites', arguments: {} });
  assert.equal(r.isError, true);
  assert.match(text(r), /CORO_MCP_EMAIL/);
  const pub = await anonClient.callTool({ name: 'listar_jornadas', arguments: {} });
  assert.equal(pub.isError, undefined);
});
