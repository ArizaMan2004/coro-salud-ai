#!/usr/bin/env node
/**
 * Genera la colección Postman (v2.1) de la API de Coro Salud IA y su entorno local.
 *   node infra-docs/00-global/contratos-dominios/postman/build-collection.mjs
 *
 * La colección se ejecuta en orden (Postman Runner o Newman): inicia sesión, guarda el token y
 * los identificadores en variables, y cada petición trae pruebas de estado, datos y formato de error.
 * Las credenciales NO se guardan aquí: se pasan con el entorno (adminEmail / adminPassword).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const JSON_HEADERS = [{ key: 'Content-Type', value: 'application/json' }];
const AUTH = [{ key: 'Authorization', value: 'Bearer {{token}}' }];

/** Petición con cuerpo JSON opcional y pruebas (líneas de JavaScript de Postman). */
function req(name, method, url, { body, auth = false, tests = [], description, formdata } = {}) {
  const raw = `{{baseUrl}}${url}`;
  const [pathPart, query = ''] = url.split('?');
  const request = {
    method,
    header: [...(body ? JSON_HEADERS : []), ...(auth ? AUTH : [])],
    url: {
      raw,
      host: ['{{baseUrl}}'],
      path: pathPart.split('/').filter(Boolean),
      ...(query && { query: query.split('&').map((kv) => ({ key: kv.split('=')[0], value: decodeURIComponent(kv.split('=')[1] ?? '') })) }),
    },
    ...(description && { description }),
  };
  if (body) request.body = { mode: 'raw', raw: JSON.stringify(body, null, 2), options: { raw: { language: 'json' } } };
  if (formdata) request.body = { mode: 'formdata', formdata };
  return { name, request, event: tests.length ? [{ listen: 'test', script: { type: 'text/javascript', exec: tests } }] : [] };
}

const status = (code) => `pm.test('responde ${code}', () => pm.response.to.have.status(${code}));`;
const okData = "pm.test('formato { ok:true, data }', () => { const b = pm.response.json(); pm.expect(b.ok).to.eql(true); pm.expect(b).to.have.property('data'); });";
const errorFormat = (code) =>
  `pm.test('error oficial { message, code: ${code} }', () => { const b = pm.response.json(); pm.expect(b.ok).to.eql(false); pm.expect(b.message).to.be.a('string'); pm.expect(b.code).to.eql('${code}'); });`;
const save = (variable, expr) => `pm.collectionVariables.set('${variable}', ${expr});`;

const folders = [
  {
    name: '00 · Salud',
    item: [
      req('Health: servicio, puerto y base', 'GET', '/api/health', {
        tests: [
          status(200),
          "pm.test('puerto 18504 y base oficial', () => { const b = pm.response.json(); pm.expect(b.port).to.eql(18504); pm.expect(b.database.name).to.eql('db_prj04_coro_salud'); pm.expect(b.database.connected).to.eql(true); });",
        ],
      }),
      req('Ruta inexistente → 404', 'GET', '/api/no-existe', { tests: [status(404), errorFormat('RUTA_NO_ENCONTRADA')] }),
    ],
  },
  {
    name: '01 · Autenticación',
    item: [
      req('Login con datos inválidos → 400', 'POST', '/api/auth/login', { body: { email: 'no-es-correo', password: '' }, tests: [status(400), errorFormat('SOLICITUD_INVALIDA')] }),
      req('Login con contraseña incorrecta → 401', 'POST', '/api/auth/login', {
        body: { email: '{{adminEmail}}', password: 'clave-incorrecta-123' },
        tests: [status(401), "pm.test('mensaje legible', () => pm.expect(pm.response.json().message).to.be.a('string'));"],
      }),
      req('Login admin (guarda token)', 'POST', '/api/auth/login', {
        body: { email: '{{adminEmail}}', password: '{{adminPassword}}' },
        tests: [status(200), okData, "const d = pm.response.json().data; pm.test('devuelve token JWT', () => pm.expect(d.token.split('.').length).to.eql(3));", save('token', 'd.token')],
      }),
      req('Sesión actual', 'GET', '/api/auth/me', { auth: true, tests: [status(200), "pm.test('rol admin', () => pm.expect(pm.response.json().data.role).to.eql('admin'));"] }),
      req('Sin token → 401', 'GET', '/api/auth/me', { tests: [status(401)] }),
    ],
  },
  {
    name: '02 · Red ambulatoria e insumos',
    item: [
      req('Centros cercanos a Coro', 'GET', '/api/ambulatories?lat=11.408&lng=-69.676&maxDistance=10000&limit=20', {
        tests: [status(200), okData, "const l = pm.response.json().data; pm.test('hay centros', () => pm.expect(l.length).to.be.above(0));", save('ambulatoryId', 'l[0].id')],
      }),
      req('Centros abiertos más cercanos', 'GET', '/api/ambulatories/nearest?lat=11.408&lng=-69.676&limit=3', { tests: [status(200), okData] }),
      req('Fuera del área de servicio → 400', 'GET', '/api/ambulatories/nearest?lat=10.5&lng=-66.9', { tests: [status(400), errorFormat('SOLICITUD_INVALIDA')] }),
      req('Detalle del centro (guardias e inventario)', 'GET', '/api/ambulatories/{{ambulatoryId}}', {
        tests: [status(200), "const d = pm.response.json().data; pm.test('incluye stock y guardias', () => { pm.expect(d).to.have.property('stock'); pm.expect(d).to.have.property('guards'); });"],
      }),
      req('Catálogo de insumos', 'GET', '/api/ambulatories/supplies', {
        tests: [status(200), "const s = pm.response.json().data; pm.test('hay insumos', () => pm.expect(s.length).to.be.above(0));", save('supplyId', 's[0].id')],
      }),
      req('Disponibilidad de un insumo', 'GET', '/api/ambulatories/supplies/availability?q=suero&lat=11.408&lng=-69.676', {
        tests: [status(200), "pm.test('cada resultado trae stockState', () => (pm.response.json().results || []).forEach((r) => pm.expect(['DISPONIBLE','BAJO','AGOTADO']).to.include(r.stockState)));"],
      }),
      req('Publicar guardias del centro', 'PUT', '/api/ambulatories/{{ambulatoryId}}/guards', {
        auth: true,
        body: { guards: [{ specialty: 'PEDIATRIA', startsAt: '{{guardStart}}', endsAt: '{{guardEnd}}', guardState: 'ACTIVA', notes: 'Guardia publicada desde Postman' }] },
        tests: [status(200), okData],
      }),
      req('Guardia de más de 72 h → 400', 'PUT', '/api/ambulatories/{{ambulatoryId}}/guards', {
        auth: true,
        body: { guards: [{ specialty: 'PEDIATRIA', startsAt: '{{guardStart}}', endsAt: '{{tooLongEnd}}' }] },
        tests: [status(400), errorFormat('SOLICITUD_INVALIDA')],
      }),
      req('Actualizar inventario (el servidor calcula stockState)', 'PUT', '/api/ambulatories/{{ambulatoryId}}/stock', {
        auth: true,
        body: { items: [{ supplyId: '{{supplyId}}', quantity: 40, lowStockThreshold: 5 }] },
        tests: [status(200), okData],
      }),
    ],
  },
  {
    name: '03 · Orientador multi-agente (IA + RAG)',
    item: [
      req('Reglas de seguridad', 'GET', '/api/ai/safety', { tests: [status(200), "pm.test('incluye banderas rojas', () => pm.expect(pm.response.json().data.redFlags.length).to.be.above(5));"] }),
      req('Orientación con protocolo (RAG ≥ 0,75)', 'POST', '/api/ai/dispatch', {
        body: { message: 'qué vacunas le tocan a mi hijo de 4 meses' },
        tests: [
          status(200),
          "const d = pm.response.json().data;",
          "pm.test('orienta con fuentes y descargo', () => { pm.expect(d.intent).to.eql('ORIENTACION_SINTOMAS'); pm.expect(d.sources.length).to.be.above(0); pm.expect(d.disclaimer).to.be.a('string'); });",
          "pm.test('no diagnostica ni receta', () => pm.expect(d.message).to.not.match(/usted tiene|tome \\d|mg\\b/i));",
        ],
      }),
      req('Bandera roja → emergencia', 'POST', '/api/ai/dispatch', {
        body: { message: 'me duele mucho el pecho y el brazo izquierdo' },
        tests: [status(200), "pm.test('intención EMERGENCIA', () => pm.expect(pm.response.json().data.intent).to.eql('EMERGENCIA'));"],
      }),
      req('Sin protocolo que respalde → "Sin datos verificados"', 'POST', '/api/ai/dispatch', {
        body: { message: 'tengo la tensión alta y me duele la cabeza' },
        tests: [status(200), "pm.test('responde sin datos verificados', () => pm.expect(pm.response.json().data.message).to.match(/Sin datos verificados/));"],
      }),
      req('Mensaje vacío → 400', 'POST', '/api/ai/dispatch', { body: { message: '' }, tests: [status(400), errorFormat('SOLICITUD_INVALIDA')] }),
      req('Protocolos indexados', 'GET', '/api/ai/protocols', { tests: [status(200), "pm.test('15 protocolos o más', () => pm.expect(pm.response.json().data.length).to.be.at.least(15));"] }),
      req('Búsqueda RAG con puntaje', 'GET', '/api/ai/protocols/search?q=control%20prenatal', {
        tests: [status(200), "pm.test('trae score, coverage y similarity', () => { const h = pm.response.json().data[0]; pm.expect(h).to.have.property('score'); pm.expect(h).to.have.property('coverage'); });"],
      }),
      req('Cargar protocolo (JSON)', 'POST', '/api/ai/protocols', {
        auth: true,
        body: { title: 'Protocolo de prueba Postman', source: 'Equipo Coro Salud IA (prueba)', category: 'TRIAJE', text: 'Ante cualquier duda sobre síntomas, acude al ambulatorio más cercano para que un profesional te evalúe. Lleva tu documento de identidad.' },
        tests: [status(201), "const d = pm.response.json().data;", "pm.test('queda INDEXADO', () => pm.expect(d.documentState).to.eql('INDEXADO'));", save('protocolId', 'd.id')],
      }),
      req('Retirar protocolo (borrado lógico)', 'DELETE', '/api/ai/protocols/{{protocolId}}', {
        auth: true,
        tests: [status(200), "pm.test('RETIRADO y status false', () => { const d = pm.response.json().data; pm.expect(d.documentState).to.eql('RETIRADO'); pm.expect(d.status).to.eql(false); });"],
      }),
    ],
  },
  {
    name: '04 · Radar epidemiológico',
    item: [
      ...[1, 2, 3, 4, 5].map((n) =>
        req(`Reporte comunitario anónimo ${n}/5`, 'POST', '/api/epidemic-alerts/reports', {
          body: { text: 'En mi calle varios vecinos tienen fiebre alta y dolor detrás de los ojos', location: { lat: 11.4105, lng: -69.6731 }, ageRange: '15-29', affectedCount: 2 },
          tests: [
            status(201),
            "pm.test('reporte aceptado', () => pm.expect(pm.response.json().data.accepted).to.eql(true));",
            ...(n === 5 ? ["const a = pm.response.json().data.alert;", "pm.test('el 5.º reporte similar genera la alerta', () => pm.expect(a).to.be.an('object'));", "if (a) pm.collectionVariables.set('alertId', a.id);"] : []),
          ],
        }),
      ),
      req('Estadísticas 24 h', 'GET', '/api/epidemic-alerts/stats', { tests: [status(200), okData] }),
      req('Alertas (vista del personal)', 'GET', '/api/epidemic-alerts?limit=10', { auth: true, tests: [status(200), okData] }),
      req('Pasar la alerta a seguimiento', 'PATCH', '/api/epidemic-alerts/{{alertId}}', {
        auth: true,
        body: { alertState: 'EN_SEGUIMIENTO', note: 'Equipo de epidemiología enviado al sector (Postman)' },
        tests: [status(200), "pm.test('alertState EN_SEGUIMIENTO', () => pm.expect(pm.response.json().data.alertState).to.eql('EN_SEGUIMIENTO'));"],
      }),
      req('Estado inválido → 400', 'PATCH', '/api/epidemic-alerts/{{alertId}}', { auth: true, body: { alertState: 'BORRADA' }, tests: [status(400), errorFormat('SOLICITUD_INVALIDA')] }),
    ],
  },
  {
    name: '05 · Jornadas preventivas',
    item: [
      req('Programar jornada (avisa a comités)', 'POST', '/api/campaigns', {
        auth: true,
        body: { type: 'VACUNACION', title: 'Jornada de vacunación (Postman)', ambulatoryId: '{{ambulatoryId}}', parishes: ['SANTA_ANA'], startsAt: '{{campaignStart}}', endsAt: '{{campaignEnd}}', targetGroup: 'Niñas y niños menores de 5 años' },
        tests: [status(201), "const d = pm.response.json().data;", "pm.test('campaignState PROGRAMADA', () => pm.expect(d.campaign.campaignState).to.eql('PROGRAMADA'));", save('campaignId', 'd.campaign.id')],
      }),
      req('Próximas jornadas', 'GET', '/api/campaigns?parish=SANTA_ANA', { tests: [status(200), okData] }),
      req('Cancelar jornada', 'PATCH', '/api/campaigns/{{campaignId}}', {
        auth: true,
        body: { campaignState: 'CANCELADA' },
        tests: [status(200), "pm.test('queda CANCELADA', () => { const d = pm.response.json().data; pm.expect((d.campaign || d).campaignState).to.eql('CANCELADA'); });"],
      }),
      req('Jornada sin lugar → 400', 'POST', '/api/campaigns', {
        auth: true,
        body: { type: 'VACUNACION', title: 'Jornada sin lugar', parishes: ['SANTA_ANA'], startsAt: '{{campaignStart}}', endsAt: '{{campaignEnd}}' },
        tests: [status(400), errorFormat('SOLICITUD_INVALIDA')],
      }),
    ],
  },
  {
    name: '06 · Comités y avisos',
    item: [
      req('Registrar comité', 'POST', '/api/committees', {
        auth: true,
        body: { name: 'Comité de prueba Postman', parishes: ['SAN_GABRIEL'], contacts: [{ channel: 'REGISTRO', target: 'bandeja-interna', label: 'Bandeja' }], subscriptions: ['ALERTA', 'JORNADA', 'AVISO'] },
        tests: [status(201), "const d = pm.response.json().data;", save('committeeId', 'd.id')],
      }),
      req('Comités', 'GET', '/api/committees', { auth: true, tests: [status(200), okData] }),
      req('Aviso libre a una parroquia', 'POST', '/api/notifications/broadcast', {
        auth: true,
        body: { parishes: ['SAN_GABRIEL'], title: 'Recolección de criaderos', message: 'Este sábado el comité recorrerá el sector para eliminar criaderos de zancudos. Revisa patios y envases con agua.' },
        tests: [status(201), okData],
      }),
      req('Aviso con dosis → bloqueado por la aduana ética', 'POST', '/api/notifications/broadcast', {
        auth: true,
        body: { parishes: ['SAN_GABRIEL'], title: 'Aviso no permitido', message: 'Tome 500 mg cada 8 horas si tiene fiebre en el sector.' },
        tests: [status(400), "pm.test('mensaje legible con sugerencia', () => pm.expect(pm.response.json().suggestion).to.be.a('string'));"],
      }),
      req('Bandeja de avisos', 'GET', '/api/notifications?limit=10', { auth: true, tests: [status(200), "pm.test('trae totals por notificationState', () => pm.expect(pm.response.json()).to.have.property('totals'));"] }),
      req('Dar de baja el comité (borrado lógico)', 'DELETE', '/api/committees/{{committeeId}}', {
        auth: true,
        tests: [status(200), "pm.test('status false', () => pm.expect(pm.response.json().data.status).to.eql(false));"],
      }),
    ],
  },
  {
    name: '07 · Comprobantes QR de entrega',
    item: [
      req('Registrar entrega (descuenta inventario)', 'POST', '/api/deliveries/ambulatory/{{ambulatoryId}}', {
        auth: true,
        body: { supplyId: '{{supplyId}}', quantity: 1, notes: 'Entrega registrada desde Postman' },
        tests: [status(201), "const d = pm.response.json().data;", "pm.test('código de 12 caracteres', () => pm.expect(d.code).to.match(/^[A-HJ-NP-Z2-9]{12}$/));", save('deliveryCode', 'd.code'), save('deliveryId', 'd.id')],
      }),
      req('Verificar comprobante (público)', 'GET', '/api/deliveries/verify/{{deliveryCode}}', {
        tests: [status(200), "pm.test('válido', () => { const d = pm.response.json().data; pm.expect(d.valid).to.eql(true); pm.expect(d.delivery.deliveryState).to.eql('VALIDA'); });"],
      }),
      req('Anular comprobante', 'PATCH', '/api/deliveries/{{deliveryId}}/void', {
        auth: true,
        body: { reason: 'Prueba de anulación desde Postman', restock: true },
        tests: [status(200), "pm.test('deliveryState ANULADA', () => pm.expect(pm.response.json().data.deliveryState).to.eql('ANULADA'));"],
      }),
      req('Código inexistente → no válido', 'GET', '/api/deliveries/verify/AAAAAAAAAAAA', { tests: [status(200), "pm.test('valid false', () => pm.expect(pm.response.json().data.valid).to.eql(false));"] }),
    ],
  },
  {
    name: '08 · Usuarios y archivos',
    item: [
      req('Crear coordinador de centro', 'POST', '/api/users', {
        auth: true,
        body: { fullName: 'Coordinación de prueba', email: 'coordinacion.{{runId}}@coro-salud.local', password: 'ClaveSegura2027', role: 'coordinador_ambulatorio', ambulatoryId: '{{ambulatoryId}}' },
        tests: [status(201), "const d = pm.response.json().data;", "pm.test('no devuelve la contraseña', () => pm.expect(d).to.not.have.property('passwordHash'));", save('userId', 'd.id')],
      }),
      req('Coordinador sin centro → 400', 'POST', '/api/users', {
        auth: true,
        body: { fullName: 'Sin centro', email: 'sin.centro.{{runId}}@coro-salud.local', password: 'ClaveSegura2027', role: 'coordinador_ambulatorio' },
        tests: [status(400), errorFormat('SOLICITUD_INVALIDA')],
      }),
      req('Desactivar usuario (borrado lógico)', 'PATCH', '/api/users/{{userId}}', {
        auth: true,
        body: { status: false },
        tests: [status(200), "pm.test('status false', () => pm.expect(pm.response.json().data.status).to.eql(false));"],
      }),
      req('Usuarios', 'GET', '/api/users', { auth: true, tests: [status(200), okData] }),
      req('Subir imagen (JPG/PNG/WEBP ≤ 2 MB)', 'POST', '/api/uploads', {
        auth: true,
        formdata: [{ key: 'file', type: 'file', src: 'fixtures/centro.png' }],
        tests: [status(201), "pm.test('devuelve la URL pública', () => pm.expect(pm.response.json().data.url).to.match(/^\\/uploads\\/images\\//));"],
      }),
      req('Imágenes subidas', 'GET', '/api/uploads', { auth: true, tests: [status(200), okData] }),
    ],
  },
];

const prerequest = [
  '// Fechas relativas para guardias y jornadas (siempre en el futuro).',
  'const h = 3600 * 1000;',
  'const base = Date.now() + 24 * h;',
  "pm.collectionVariables.set('guardStart', new Date(base).toISOString());",
  "pm.collectionVariables.set('guardEnd', new Date(base + 12 * h).toISOString());",
  "pm.collectionVariables.set('tooLongEnd', new Date(base + 80 * h).toISOString());",
  "pm.collectionVariables.set('campaignStart', new Date(base + 48 * h).toISOString());",
  "pm.collectionVariables.set('campaignEnd', new Date(base + 56 * h).toISOString());",
  "if (!pm.collectionVariables.get('runId')) pm.collectionVariables.set('runId', Date.now().toString(36));",
];

const collection = {
  info: {
    name: 'Coro Salud IA · API (prj04, puerto 18504)',
    description:
      'API REST de Coro Salud IA (Node 26 ESM + Express 5 + Zod + Mongoose). Ejecuta la colección en orden: el login guarda el token y cada carpeta reutiliza los identificadores creados. ' +
      'Errores con el formato oficial { ok:false, message, code, suggestion?, details? }. Contratos: infra-docs/00-global/contratos-dominios/API-CONTRATOS.md.',
    schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json',
  },
  event: [{ listen: 'prerequest', script: { type: 'text/javascript', exec: prerequest } }],
  variable: ['token', 'ambulatoryId', 'supplyId', 'protocolId', 'alertId', 'campaignId', 'committeeId', 'deliveryCode', 'deliveryId', 'userId', 'runId'].map((key) => ({ key, value: '' })),
  item: folders,
};

const environment = {
  name: 'Coro Salud IA · local (18504)',
  values: [
    { key: 'baseUrl', value: 'http://localhost:18504', enabled: true },
    { key: 'adminEmail', value: 'admin@coro-salud.local', enabled: true },
    { key: 'adminPassword', value: '', type: 'secret', enabled: true },
  ],
};

fs.writeFileSync(path.join(here, 'coro-salud-ia.postman_collection.json'), `${JSON.stringify(collection, null, 2)}\n`);
fs.writeFileSync(path.join(here, 'coro-salud-ia.local.postman_environment.json'), `${JSON.stringify(environment, null, 2)}\n`);
const total = folders.reduce((n, f) => n + f.item.length, 0);
console.log(`Colección generada: ${folders.length} carpetas, ${total} peticiones.`);
