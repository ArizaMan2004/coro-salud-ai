/**
 * Orquestador del Motor de Despacho Multi-Agente (Router → Workers).
 *
 *   Zod entrada → RedFlagAgent → RouterAgent → Worker → Zod salida (ética) → respuesta
 *
 * Ver context/system_context.md §5. El LLM (si está activo) solo clasifica y
 * redacta; las reglas de seguridad son deterministas y se aplican siempre.
 */
import { env } from '../../config/env.js';
import { normalize } from '../../helpers/text.js';
import { DISCLAIMER, safeFallbackMessage } from './config/ethics.js';
import { DispatchOutputSchema } from './ai.schema.js';
import { DispatchLog } from './dispatchLog.model.js';
import { detectRedFlags, emergencyMessage } from './agents/redFlagAgent.js';
import { RouteSchema, routeLocal } from './agents/routerAgent.js';
import { centersText, composeLocal, retrieveForTriage } from './agents/triageAgent.js';
import { listAmbulatories, nearestEmergency, nearestOpen, searchAvailability } from '../ambulatories/ambulatories.service.js';
import { presentAlert, submitReport } from '../epidemic-alerts/radar.service.js';

/** El ciudadano pide un medicamento o una dosis: se explica por qué no se responde eso. */
const MEDICATION_REQUEST = /\b(pastilla\w*|medicamento\w*|medicina\w*|remedio\w*|jarabe\w*|antibiotico\w*|dosis|que (me |le )?(tomo|tomar|doy|puedo dar|puedo tomar)|cuanto (le )?(doy|tomo))\b/;
const NO_PRESCRIPTION =
  'No podemos recomendarte medicamentos ni dosis: eso solo puede indicarlo un profesional de la salud después de evaluarte.';

const ASK_LOCATION = 'Si compartes tu ubicación puedo indicarte el centro abierto más cercano.';

const OUT_OF_SCOPE =
  'Soy el orientador de Coro Salud Pública IA. Puedo ayudarte a: (1) orientarte sobre síntomas y a dónde acudir, ' +
  '(2) encontrar el ambulatorio o CDI abierto más cercano y sus guardias, (3) saber dónde hay vacunas, sueros o nebulizaciones, ' +
  'y (4) reportar de forma anónima varios casos de síntomas en tu comunidad. ¿En qué te ayudo?';

const toCenter = (c) => ({
  ambulatoryId: c.id,
  name: c.name,
  type: c.type,
  ...(c.distanceMeters !== undefined && { distanceMeters: c.distanceMeters }),
  openNow: c.openNow,
  activeGuards: c.activeGuards.map((g) => g.specialty),
  possiblyOutdated: c.possiblyOutdated,
});

const STATUS_TEXT = { DISPONIBLE: 'disponible', BAJO: 'quedan pocas unidades', AGOTADO: 'agotado' };

let llm = null;
async function getLlm() {
  if (env.AI_PROVIDER !== 'anthropic') return null;
  llm ??= await import('./llm/anthropic.js');
  return llm;
}

/** Centros sugeridos para una orientación o búsqueda. */
async function findCenters(location, specialty, limit = 3) {
  if (location) {
    const near = await nearestOpen({ ...location, specialty, limit });
    if (near.length || !specialty) return near;
    return nearestOpen({ ...location, limit }); // sin la especialidad, al menos uno abierto
  }
  return listAmbulatories({ specialty, openNow: true, limit, maxDistance: 10000 });
}

/* ───────────── Workers ───────────── */

async function triageWorker({ message, location }, route, trace) {
  trace.agents.push('TriageOrientationAgent');
  const chunks = await retrieveForTriage(message, route);
  trace.chunkIds = chunks.map((c) => c.chunkId);
  const centers = await findCenters(location, route.specialty);

  const localText = composeLocal(message, chunks);
  let text = localText;
  const provider = await getLlm();
  if (provider && chunks.length) {
    try {
      const drafted = await provider.composeOrientation({ message, chunks, centersText: centersText(centers), meter: trace.meter });
      if (drafted) {
        text = drafted;
        trace.mode = 'anthropic';
        trace.localAlternative = localText;
      }
    } catch (err) {
      trace.llmError = err?.name ?? 'Error';
    }
  }

  const parts = [text];
  if (MEDICATION_REQUEST.test(normalize(message))) parts.unshift(NO_PRESCRIPTION);
  if (centers.length) parts.push(`Centros abiertos que te pueden atender:\n${centersText(centers)}`);
  else if (!location) parts.push(ASK_LOCATION);

  return {
    intent: 'ORIENTACION_SINTOMAS',
    message: parts.join('\n\n'),
    recommendedCenters: centers.map(toCenter),
    sources: dedupeSources(chunks),
    needsLocation: !location,
  };
}

async function locatorWorker({ location }, route, trace) {
  trace.agents.push('AmbulatoryLocatorAgent');
  const centers = await findCenters(location, route.specialty, 3);
  const what = route.specialty ? ` con ${route.specialty.toLowerCase().replace(/_/g, ' ')}` : '';
  let message;
  if (centers.length) {
    message = `${location ? 'Estos son los centros abiertos más cercanos' : 'Estos centros están abiertos ahora'}${what}:\n${centersText(centers)}`;
    if (centers.some((c) => c.possiblyOutdated)) message += '\n\nAlgunos datos tienen más de 24 horas sin actualizarse; si puedes, confirma por teléfono antes de ir.';
    if (!location) message += `\n\n${ASK_LOCATION}`;
  } else {
    message = `No encontré centros abiertos${what} en este momento${location ? ' cerca de tu ubicación' : ''}. Si es urgente, acude a la emergencia del hospital.`;
  }
  return { intent: 'BUSCAR_CENTRO', message, recommendedCenters: centers.map(toCenter), needsLocation: !location };
}

async function supplyWorker({ location }, route, trace) {
  trace.agents.push('SupplyAgent');
  const { supplies, results } = await searchAvailability({
    q: route.supplyQuery,
    includeOutOfStock: false,
    maxDistance: 30000,
    limit: 5,
    ...(location ?? {}),
  });
  if (supplies.length === 0) {
    return {
      intent: 'BUSCAR_INSUMO',
      message: 'No encontré ese insumo en el catálogo de la red ambulatoria. Revisa el nombre o consulta la lista completa en el buscador de insumos.',
      needsLocation: false,
    };
  }
  if (results.length === 0) {
    return {
      intent: 'BUSCAR_INSUMO',
      message: `Por ahora ningún centro reporta existencia de ${supplies.map((s) => s.name).join(', ')}. Vuelve a consultar más tarde o pregunta en tu ambulatorio.`,
      needsLocation: !location,
    };
  }
  const lines = results.map((r) => {
    const dist = r.center.distanceMeters !== undefined ? ` (a ${(r.center.distanceMeters / 1000).toFixed(1)} km)` : '';
    return `• ${r.supply.name}: ${STATUS_TEXT[r.stockState]} en ${r.center.name}${dist}`;
  });
  const needsOrder = results.some((r) => r.supply.requiresPrescription);
  let message = `Esto es lo que reportan los centros:\n${lines.join('\n')}`;
  if (needsOrder) message += '\n\nAlgunos de estos insumos requieren orden médica para su entrega.';
  if (!location) message += `\n\n${ASK_LOCATION}`;
  return {
    intent: 'BUSCAR_INSUMO',
    message,
    supplies: results.map((r) => ({
      supply: r.supply.name,
      stockState: r.stockState,
      requiresPrescription: r.supply.requiresPrescription,
      center: r.center.name,
      ambulatoryId: r.center.id,
      ...(r.center.distanceMeters !== undefined && { distanceMeters: r.center.distanceMeters }),
    })),
    needsLocation: !location,
  };
}

async function reportWorker({ message, location, ageRange }, _route, trace, io) {
  trace.agents.push('EpidemicReportAgent');
  if (!location) {
    return {
      intent: 'REPORTAR_SINTOMAS',
      message: 'Para registrar tu reporte anónimo necesito tu ubicación aproximada (se guarda redondeada a unos 100 metros y a los 7 días se archiva sin los detalles). Activa la ubicación y vuelve a enviarlo.',
      needsLocation: true,
    };
  }
  const { report, alert } = await submitReport(
    { text: message, lat: location.lat, lng: location.lng, ageRange: ageRange ?? 'NO_INDICA', affectedCount: 1, source: 'ORIENTADOR' },
    { io },
  );
  return {
    intent: 'REPORTAR_SINTOMAS',
    message:
      'Gracias, registramos tu reporte de forma anónima (sin guardar tu texto). Si tú o alguien de tu casa tiene síntomas, acude al ambulatorio más cercano para ser evaluado.' +
      (alert ? ' Ya hay otros reportes parecidos en tu sector y el equipo epidemiológico fue alertado.' : ''),
    alert: alert ? presentAlert(alert) : null,
    needsLocation: false,
    _category: report.symptomCategory,
  };
}

const dedupeSources = (chunks) => {
  const seen = new Map();
  for (const c of chunks) if (!seen.has(c.documentId)) seen.set(c.documentId, { documentId: c.documentId, title: c.title, source: c.source, isDemo: Boolean(c.isDemo) });
  return [...seen.values()];
};

/* ───────────── Orquestador ───────────── */

export async function dispatch(input, { io } = {}) {
  const started = Date.now();
  const trace = { agents: ['RedFlagAgent'], mode: 'local', chunkIds: [], redFlagIds: [], meter: {} };
  let result;
  let route = { intent: 'EMERGENCIA' };

  // 1) Banderas rojas SIEMPRE primero (sin LLM, sin RAG, sin escritura en BD).
  const flags = detectRedFlags(input.message);
  if (flags.length) {
    trace.redFlagIds = flags.map((f) => f.id);
    const center = await nearestEmergency(input.location ?? {});
    result = {
      intent: 'EMERGENCIA',
      message: emergencyMessage(flags, center),
      redFlag: true,
      redFlags: flags,
      recommendedCenters: center ? [toCenter(center)] : [],
    };
  } else {
    // 2) Enrutador (Claude opcional con validación Zod; si falla, local).
    trace.agents.push('RouterAgent');
    route = routeLocal(input.message, { intentHint: input.intentHint });
    const provider = await getLlm();
    if (provider && !input.intentHint) {
      try {
        const parsed = RouteSchema.safeParse(await provider.classifyIntent(input.message, { meter: trace.meter }));
        if (parsed.success) route = parsed.data;
      } catch (err) {
        trace.llmError = err?.name ?? 'Error';
      }
    }

    // 3) Worker especializado.
    switch (route.intent) {
      case 'ORIENTACION_SINTOMAS':
        result = await triageWorker(input, route, trace);
        break;
      case 'BUSCAR_CENTRO':
        result = await locatorWorker(input, route, trace);
        break;
      case 'BUSCAR_INSUMO':
        result = await supplyWorker(input, route, trace);
        break;
      case 'REPORTAR_SINTOMAS':
        result = await reportWorker(input, route, trace, io);
        break;
      default:
        result = { intent: 'FUERA_DE_ALCANCE', message: OUT_OF_SCOPE };
    }
  }

  // 4) Aduana Zod de salida (reglas éticas). Nunca sale una respuesta que la incumpla.
  const build = (r, mode) => ({
    intent: r.intent,
    message: r.message,
    redFlag: r.redFlag ?? false,
    redFlags: r.redFlags ?? [],
    recommendedCenters: r.recommendedCenters ?? [],
    supplies: r.supplies ?? [],
    sources: r.sources ?? [],
    needsLocation: r.needsLocation ?? false,
    alert: r.alert ?? null,
    disclaimer: DISCLAIMER,
    mode,
  });

  let output = DispatchOutputSchema.safeParse(build(result, trace.mode));
  let blocked = false;
  let violations = [];
  if (!output.success) {
    blocked = true;
    violations = output.error.issues.map((i) => i.params?.ruleId ?? i.path.join('.'));
    // Si lo bloqueado fue el texto del LLM, se intenta la versión local extractiva.
    if (trace.localAlternative) {
      const retry = DispatchOutputSchema.safeParse(
        build({ ...result, message: result.message.replace(/^[\s\S]*?(?=\n\nCentros abiertos|$)/, trace.localAlternative) }, 'local'),
      );
      if (retry.success) output = retry;
    }
    if (!output.success) {
      output = DispatchOutputSchema.safeParse(
        build({ ...result, message: safeFallbackMessage(), sources: [], supplies: [] }, 'local'),
      );
    }
  }

  const latencyMs = Date.now() - started;
  DispatchLog.create({
    intent: output.data.intent,
    agents: trace.agents,
    mode: output.data.mode,
    redFlagIds: trace.redFlagIds,
    chunkIds: trace.chunkIds,
    hadLocation: Boolean(input.location),
    blockedByEthics: blocked,
    ethicsViolations: violations,
    llmError: trace.llmError,
    latencyMs,
    inputTokens: trace.meter.inputTokens ?? 0,
    outputTokens: trace.meter.outputTokens ?? 0,
    costUsd: trace.meter.costUsd ?? 0,
  }).catch((err) => console.error('[dispatch] no se pudo guardar el log', err?.message));

  return { ...output.data, latencyMs };
}
