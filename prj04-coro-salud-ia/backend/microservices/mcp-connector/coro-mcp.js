/**
 * Servidor MCP "coro-salud" — Conector institucional de jornadas preventivas
 * y alertas epidemiológicas (Prompt 3.1 / OE5).
 *
 * Expone a un asistente de IA (OpenCode, Claude, etc.) herramientas para
 * consultar el radar y las jornadas, programar o suspender jornadas y enviar
 * avisos a los comités de salud por parroquia. Todo pasa por la API REST, así
 * que aplican las mismas validaciones Zod, roles y reglas éticas.
 */
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { CoroApiError } from './api-client.js';

const PARISHES = ['SANTA_ANA', 'SAN_ANTONIO', 'SAN_GABRIEL', 'GUZMAN_GUILLERMO', 'LA_VELA_DE_CORO'];
const ALERT_STATES = ['ACTIVA', 'EN_SEGUIMIENTO', 'CERRADA', 'DESCARTADA'];
const CAMPAIGN_TYPES = ['VACUNACION', 'CONTROL_PRENATAL', 'FUMIGACION', 'DESPARASITACION', 'OTRA'];

const PARISH_LABEL = {
  SANTA_ANA: 'Santa Ana',
  SAN_ANTONIO: 'San Antonio',
  SAN_GABRIEL: 'San Gabriel',
  GUZMAN_GUILLERMO: 'Guzmán Guillermo',
  LA_VELA_DE_CORO: 'La Vela de Coro',
};
const parishText = (list) => list.map((p) => PARISH_LABEL[p] ?? p).join(', ');
const when = (iso) =>
  new Intl.DateTimeFormat('es-VE', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/Caracas' }).format(new Date(iso));

const parishEnum = z.enum(PARISHES).describe('Parroquia: SANTA_ANA, SAN_ANTONIO, SAN_GABRIEL, GUZMAN_GUILLERMO o LA_VELA_DE_CORO');

/** Respuesta de herramienta: texto legible + datos estructurados. */
const ok = (text, data) => ({ content: [{ type: 'text', text }], structuredContent: data });

/** Convierte errores de la API en un resultado de error legible (no excepción). */
async function safely(fn) {
  try {
    return await fn();
  } catch (err) {
    const e = err instanceof CoroApiError ? err : new CoroApiError('Ocurrió un error inesperado en el conector.');
    const lines = [`Error: ${e.message}`];
    if (e.details?.length) lines.push(...e.details.map((d) => `- ${d.field}: ${d.message}`));
    if (e.suggestion) lines.push(`Sugerencia: ${e.suggestion}`);
    return { content: [{ type: 'text', text: lines.join('\n') }], isError: true };
  }
}

/**
 * @param {{ api: import('./api-client.js').CoroApiClient }} deps
 */
export function createCoroMcpServer({ api }) {
  const server = new McpServer(
    { name: 'coro-salud', version: '1.0.0' },
    {
      instructions:
        'Conector de Coro Salud Pública IA (Coro y La Vela, Falcón). Úsalo para consultar alertas del radar ' +
        'epidemiológico y jornadas preventivas, programar o suspender jornadas y avisar a los comités de salud por parroquia. ' +
        'Nunca redactes avisos con medicamentos, dosis ni diagnósticos: el sistema los rechaza. Confirma con la persona ' +
        'antes de enviar avisos o programar jornadas.',
    },
  );

  /* ───────── Consultas ───────── */

  server.registerTool(
    'consultar_alertas',
    {
      title: 'Consultar alertas epidemiológicas',
      description: 'Lista las alertas del radar (por defecto las abiertas: ACTIVA y EN_SEGUIMIENTO), con parroquia, categoría y número de reportes.',
      inputSchema: { estado: z.enum(ALERT_STATES).optional().describe('Filtrar por estado') },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    ({ estado }) =>
      safely(async () => {
        const { data } = await api.get(`/api/epidemic-alerts?limit=50${estado ? `&alertState=${estado}` : ''}`);
        const list = estado ? data : data.filter((a) => a.alertState === 'ACTIVA' || a.alertState === 'EN_SEGUIMIENTO');
        const text = list.length
          ? list
              .map((a) => `• [${a.id}] ${a.symptomCategory} en ${PARISH_LABEL[a.parish]} — ${a.reportCount} reportes, severidad ${a.severity}, estado ${a.alertState}, actualizada ${when(a.updatedAt)}`)
              .join('\n')
          : 'No hay alertas con ese criterio.';
        return ok(text, { alertas: list });
      }),
  );

  server.registerTool(
    'estadisticas_radar',
    {
      title: 'Estadísticas del radar (24 h)',
      description: 'Totales de reportes comunitarios de las últimas 24 horas por parroquia y por tipo de síntomas, y la regla del radar.',
      inputSchema: {},
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    () =>
      safely(async () => {
        const { data } = await api.get('/api/epidemic-alerts/stats', { auth: false });
        const parishes = Object.entries(data.byParish).map(([p, n]) => `${PARISH_LABEL[p] ?? p}: ${n}`).join(', ') || 'sin reportes';
        const cats = Object.entries(data.byCategory).map(([c, n]) => `${c}: ${n}`).join(', ') || 'sin reportes';
        const r = data.rule;
        return ok(
          `Reportes 24 h: ${data.total}. Alertas abiertas: ${data.activeAlerts}.\nPor parroquia: ${parishes}.\nPor categoría: ${cats}.\nRegla: ≥${r.minReports} reportes, similitud ≥${r.minSimilarity}, ${r.radiusMeters} m, ${r.windowHours} h.`,
          data,
        );
      }),
  );

  server.registerTool(
    'listar_jornadas',
    {
      title: 'Listar jornadas preventivas',
      description: 'Próximas jornadas de vacunación, control prenatal, fumigación, etc. Puede filtrarse por parroquia.',
      inputSchema: {
        parroquia: parishEnum.optional(),
        incluir_pasadas: z.boolean().default(false).describe('Incluir jornadas finalizadas o canceladas'),
      },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    ({ parroquia, incluir_pasadas }) =>
      safely(async () => {
        const qs = new URLSearchParams({ limit: '50', includePast: String(incluir_pasadas) });
        if (parroquia) qs.set('parish', parroquia);
        const { data } = await api.get(`/api/campaigns?${qs}`, { auth: false });
        const text = data.length
          ? data
              .map((c) => `• [${c.id}] ${c.title} (${c.type}) — ${when(c.startsAt)}; ${c.ambulatory?.name ?? c.place ?? 'lugar por confirmar'}; parroquias: ${parishText(c.parishes)}; estado ${c.campaignState}${c.notifiedAt ? '; comités avisados' : ''}`)
              .join('\n')
          : 'No hay jornadas programadas con ese criterio.';
        return ok(text, { jornadas: data });
      }),
  );

  server.registerTool(
    'listar_comites',
    {
      title: 'Listar comités de salud',
      description: 'Comités de salud comunitarios que reciben avisos, con sus parroquias, suscripciones y canales (contactos enmascarados).',
      inputSchema: {},
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    () =>
      safely(async () => {
        const { data } = await api.get('/api/committees');
        const text = data.length
          ? data
              .map((c) => `• ${c.name} — ${parishText(c.parishes)} — canales: ${c.contacts.map((k) => k.channel).join(', ')} — recibe: ${c.subscriptions.join(', ')}${c.isActive ? '' : ' (inactivo)'}`)
              .join('\n')
          : 'No hay comités registrados.';
        return ok(text, { comites: data });
      }),
  );

  server.registerTool(
    'historial_avisos',
    {
      title: 'Historial de avisos enviados',
      description: 'Bandeja de salida del conector: avisos enviados, simulados o fallidos a los comités.',
      inputSchema: {
        estado: z.enum(['PENDIENTE', 'ENVIADO', 'SIMULADO', 'FALLIDO']).optional(),
        tipo: z.enum(['ALERTA', 'JORNADA', 'AVISO']).optional(),
        limite: z.number().int().min(1).max(100).default(20),
      },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    ({ estado, tipo, limite }) =>
      safely(async () => {
        const qs = new URLSearchParams({ limit: String(limite) });
        if (estado) qs.set('notificationState', estado);
        if (tipo) qs.set('kind', tipo);
        const res = await api.get(`/api/notifications?${qs}`);
        const header = `Modo de entrega: ${res.delivery}. Totales: ${Object.entries(res.totals).map(([k, v]) => `${k} ${v}`).join(', ') || 'ninguno'}.`;
        const lines = res.data.map((n) => `• [${n.id}] ${n.notificationState} · ${n.kind} · ${n.committeeName} vía ${n.channel} — ${n.title}${n.lastError ? ` (error: ${n.lastError})` : ''}`);
        return ok([header, ...lines].join('\n'), { modo: res.delivery, totales: res.totals, avisos: res.data });
      }),
  );

  /* ───────── Acciones ───────── */

  server.registerTool(
    'programar_jornada',
    {
      title: 'Programar jornada preventiva',
      description:
        'Programa una jornada (vacunación, control prenatal, fumigación...) y avisa automáticamente a los comités de las parroquias indicadas. Confirma los datos con la persona antes de usarla.',
      inputSchema: {
        tipo: z.enum(CAMPAIGN_TYPES),
        titulo: z.string().min(5).max(150),
        descripcion: z.string().max(1000).optional(),
        parroquias: z.array(parishEnum).min(1).max(5),
        inicio: z.string().describe('Fecha y hora de inicio en ISO 8601, p. ej. 2026-12-20T08:00:00-04:00'),
        fin: z.string().describe('Fecha y hora de fin en ISO 8601'),
        centro_codigo: z.string().optional().describe('Código del centro, p. ej. SAN-ANA, CDI-CORO, HUVG'),
        lugar: z.string().max(200).optional().describe('Lugar si no es un centro de salud'),
        dirigida_a: z.string().max(120).optional(),
        avisar: z.boolean().default(true).describe('Avisar a los comités al programarla'),
      },
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: true },
    },
    (args) =>
      safely(async () => {
        let ambulatoryId;
        if (args.centro_codigo) {
          const { data: centers } = await api.get('/api/ambulatories?limit=100&maxDistance=50000', { auth: false });
          const found = centers.find((c) => c.code.toUpperCase() === args.centro_codigo.toUpperCase());
          if (!found) {
            throw new CoroApiError(`No existe un centro con código ${args.centro_codigo}.`, {
              suggestion: `Códigos disponibles: ${centers.map((c) => c.code).join(', ')}`,
            });
          }
          ambulatoryId = found.id;
        }
        const { data } = await api.post('/api/campaigns', {
          type: args.tipo,
          title: args.titulo,
          description: args.descripcion,
          parishes: args.parroquias,
          startsAt: args.inicio,
          endsAt: args.fin,
          ambulatoryId,
          place: args.lugar,
          targetGroup: args.dirigida_a,
          notify: args.avisar,
        });
        const n = data.notifications;
        const avisos = n ? `Avisos: ${n.notifications} a ${n.committees} comité(s) — enviados ${n.sent}, simulados ${n.simulated}, fallidos ${n.failed}.` : 'No se avisó a los comités.';
        return ok(`Jornada programada [${data.campaign.id}]: ${data.campaign.title}, ${when(data.campaign.startsAt)}. ${avisos}`, data);
      }),
  );

  server.registerTool(
    'suspender_jornada',
    {
      title: 'Suspender jornada',
      description: 'Cancela una jornada programada y avisa la suspensión a los comités de sus parroquias.',
      inputSchema: { jornada_id: z.string().regex(/^[a-f\d]{24}$/i, 'ID de jornada inválido') },
      annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: true },
    },
    ({ jornada_id }) =>
      safely(async () => {
        const { data } = await api.patch(`/api/campaigns/${jornada_id}`, { campaignState: 'CANCELADA' });
        const n = data.notifications;
        return ok(`Jornada suspendida: ${data.campaign.title}.${n ? ` Se avisó a ${n.committees} comité(s).` : ''}`, data);
      }),
  );

  server.registerTool(
    'enviar_aviso',
    {
      title: 'Enviar aviso a comités de salud',
      description:
        'Envía un aviso preventivo libre a los comités de salud de una o más parroquias. No puede contener medicamentos, dosis ni diagnósticos. Confirma el texto con la persona antes de enviarlo.',
      inputSchema: {
        parroquias: z.array(parishEnum).min(1).max(5),
        titulo: z.string().min(5).max(120),
        mensaje: z.string().min(10).max(1500),
      },
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: true },
    },
    ({ parroquias, titulo, mensaje }) =>
      safely(async () => {
        const { data } = await api.post('/api/notifications/broadcast', { parishes: parroquias, title: titulo, message: mensaje });
        return ok(
          `Aviso enviado a ${data.committees} comité(s) de ${parishText(parroquias)}: ${data.notifications} avisos (enviados ${data.sent}, simulados ${data.simulated}, fallidos ${data.failed}).`,
          data,
        );
      }),
  );

  server.registerTool(
    'actualizar_alerta',
    {
      title: 'Actualizar estado de una alerta',
      description: 'Cambia el estado de una alerta del radar (EN_SEGUIMIENTO, CERRADA, DESCARTADA...) con una nota opcional.',
      inputSchema: {
        alerta_id: z.string().regex(/^[a-f\d]{24}$/i, 'ID de alerta inválido'),
        estado: z.enum(ALERT_STATES),
        nota: z.string().max(500).optional(),
      },
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    },
    ({ alerta_id, estado, nota }) =>
      safely(async () => {
        const { data } = await api.patch(`/api/epidemic-alerts/${alerta_id}`, { alertState: estado, note: nota });
        return ok(`Alerta ${data.id} ahora está ${data.alertState}.`, data);
      }),
  );

  server.registerTool(
    'reintentar_avisos_fallidos',
    {
      title: 'Reintentar avisos fallidos',
      description: 'Vuelve a intentar la entrega de los avisos que fallaron (por ejemplo, si un canal estaba caído).',
      inputSchema: {},
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: true },
    },
    () =>
      safely(async () => {
        const { data } = await api.get('/api/notifications?notificationState=FALLIDO&limit=100');
        const results = [];
        for (const n of data) results.push((await api.post(`/api/notifications/${n.id}/retry`)).data);
        const ok2 = results.filter((r) => r.notificationState !== 'FALLIDO').length;
        return ok(
          data.length ? `Reintentados ${data.length}: ${ok2} entregados o simulados, ${data.length - ok2} siguen fallando.` : 'No hay avisos fallidos.',
          { reintentados: results },
        );
      }),
  );

  /* ───────── Recurso de referencia ───────── */

  server.registerResource(
    'reglas-seguridad',
    'coro://reglas-seguridad',
    { title: 'Reglas de seguridad clínica', description: 'Descargo, contactos de emergencia, banderas rojas y regla del radar vigentes.', mimeType: 'application/json' },
    async (uri) => {
      const { data } = await api.get('/api/ai/safety', { auth: false });
      return { contents: [{ uri: uri.href, mimeType: 'application/json', text: JSON.stringify(data, null, 2) }] };
    },
  );

  return server;
}
