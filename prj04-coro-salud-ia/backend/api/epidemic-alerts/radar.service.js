/**
 * Radar epidemiológico (context/system_context.md §7).
 * Regla: ≥ RADAR_MIN_REPORTS reportes con similitud ≥ RADAR_MIN_SIMILARITY,
 * a ≤ RADAR_RADIUS_METERS, dentro de RADAR_WINDOW_HOURS → alerta por Socket.IO.
 */
import { CommunityReport, EpidemicAlert } from './epidemic.models.js';
import { env } from '../../config/env.js';
import { nearestParish, roundForPrivacy, toPoint } from '../../helpers/geo.js';
import { normalize } from '../../helpers/text.js';
import { classifySymptoms, extractConcepts } from '../ai/rag/concepts.js';
import { EMBEDDING_MODEL, cosineSimilarity, embed } from '../ai/rag/embedder.js';
import { DISCLAIMER } from '../ai/config/ethics.js';
import { notifyAlert } from '../notifications/notifier.service.js';

export const radarRule = () => ({
  minReports: env.RADAR_MIN_REPORTS,
  minSimilarity: env.RADAR_MIN_SIMILARITY,
  radiusMeters: env.RADAR_RADIUS_METERS,
  windowHours: env.RADAR_WINDOW_HOURS,
});

const RECOMMENDATIONS = {
  FEBRIL:
    'Posible agrupamiento de cuadros febriles. Se sugiere evaluar búsqueda activa de casos, control de criaderos de zancudos y jornada preventiva en el sector.',
  GASTROINTESTINAL:
    'Posible agrupamiento de cuadros gastrointestinales. Se sugiere verificar la calidad del agua de consumo y reforzar educación sobre hidratación e higiene.',
  RESPIRATORIO:
    'Posible agrupamiento de cuadros respiratorios. Se sugiere vigilar casos en niños y adultos mayores y evaluar jornada de vacunación.',
  ERUPTIVO: 'Posible agrupamiento de cuadros eruptivos. Se sugiere evaluación por el equipo epidemiológico y revisión de esquemas de vacunación.',
  OTRO: 'Posible agrupamiento de síntomas similares. Se sugiere evaluación por el equipo epidemiológico.',
};

/** Vista pública (sin IDs de reportes). */
export function presentAlert(a, { full = false } = {}) {
  return {
    id: String(a._id),
    symptomCategory: a.symptomCategory,
    parish: a.parish,
    centroid: { lat: a.centroid.coordinates[1], lng: a.centroid.coordinates[0] },
    radiusMeters: a.radiusMeters,
    reportCount: a.reportCount,
    affectedEstimate: a.affectedEstimate,
    avgSimilarity: Math.round((a.avgSimilarity ?? 0) * 100) / 100,
    topConcepts: a.topConcepts,
    severity: a.severity,
    alertState: a.alertState,
    windowStart: a.windowStart,
    windowEnd: a.windowEnd,
    recommendation: RECOMMENDATIONS[a.symptomCategory],
    disclaimer: 'Alerta preventiva automática: requiere validación del equipo epidemiológico antes de comunicarse como brote confirmado.',
    createdAt: a.createdAt,
    updatedAt: a.updatedAt,
    ...(full && { reportIds: (a.reportIds ?? []).map(String), history: a.history }),
  };
}

/** Prepara el reporte sin guardar texto: conceptos, categoría, vector y ubicación redondeada. */
export async function buildReport({ text, lat, lng, ageRange, affectedCount, source }) {
  const concepts = extractConcepts(normalize(text));
  const rLat = roundForPrivacy(lat);
  const rLng = roundForPrivacy(lng);
  return {
    symptomCategory: classifySymptoms(concepts),
    concepts,
    embedding: await embed(text),
    embeddingModel: EMBEDDING_MODEL,
    location: toPoint(rLat, rLng),
    parish: nearestParish(rLat, rLng),
    ageRange,
    affectedCount,
    source,
  };
}

const mostFrequent = (lists, max = 5) => {
  const counts = new Map();
  for (const l of lists) for (const c of l) counts.set(c, (counts.get(c) ?? 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, max).map(([c]) => c);
};

/**
 * Guarda un reporte y evalúa el radar. Devuelve { report, alert, created, clusterSize }.
 * Emite `epidemic:alert` (nueva) o `epidemic:alert:updated` por Socket.IO.
 */
export async function submitReport(input, { io, now = new Date(), awaitNotifications = false } = {}) {
  const rule = radarRule();
  const report = await CommunityReport.create({ ...(await buildReport(input)), createdAt: now });

  const since = new Date(now.getTime() - rule.windowHours * 3600 * 1000);
  const neighbors = await CommunityReport.find({
    _id: { $ne: report._id },
    status: true,
    createdAt: { $gte: since, $lte: now },
    embeddingModel: report.embeddingModel,
    location: { $nearSphere: { $geometry: report.location, $maxDistance: rule.radiusMeters } },
  }).lean();

  const similar = neighbors
    .map((n) => ({ ...n, similarity: cosineSimilarity(report.embedding, n.embedding) }))
    .filter((n) => n.similarity >= rule.minSimilarity);

  const clusterSize = similar.length + 1;
  if (clusterSize < rule.minReports) return { report, alert: null, created: false, clusterSize };

  const members = [{ ...report.toObject(), similarity: 1 }, ...similar];
  const avgSimilarity = similar.reduce((acc, n) => acc + n.similarity, 0) / similar.length;

  // ¿Ya hay una alerta abierta de la misma categoría cerca? Se actualiza en lugar de duplicar.
  let alert = await EpidemicAlert.findOne({
    status: true,
    alertState: { $in: ['ACTIVA', 'EN_SEGUIMIENTO'] },
    symptomCategory: report.symptomCategory,
    windowEnd: { $gte: since },
    centroid: { $nearSphere: { $geometry: report.location, $maxDistance: rule.radiusMeters } },
  });
  const created = !alert;
  const previousSeverity = alert?.severity;

  const ids = new Set([...(alert?.reportIds ?? []).map(String), ...members.map((m) => String(m._id))]);
  const all = await CommunityReport.find({ _id: { $in: [...ids] } }).lean();
  const lat = all.reduce((acc, r) => acc + r.location.coordinates[1], 0) / all.length;
  const lng = all.reduce((acc, r) => acc + r.location.coordinates[0], 0) / all.length;
  const reportCount = all.length;

  const data = {
    symptomCategory: report.symptomCategory,
    centroid: toPoint(lat, lng),
    radiusMeters: rule.radiusMeters,
    reportIds: all.map((r) => r._id),
    reportCount,
    affectedEstimate: all.reduce((acc, r) => acc + (r.affectedCount ?? 1), 0),
    avgSimilarity: created ? avgSimilarity : Math.max(alert.avgSimilarity ?? 0, avgSimilarity),
    topConcepts: mostFrequent(all.map((r) => r.concepts)),
    parish: nearestParish(lat, lng),
    severity: reportCount >= rule.minReports * 2 ? 'ALTA' : 'PREVENTIVA',
    windowStart: new Date(Math.min(...all.map((r) => new Date(r.createdAt).getTime()))),
    windowEnd: now,
  };

  if (created) {
    alert = await EpidemicAlert.create({ ...data, history: [{ alertState: 'ACTIVA', note: 'Alerta creada automáticamente por el radar', at: now }] });
  } else {
    Object.assign(alert, data);
    await alert.save();
  }
  await CommunityReport.updateMany({ _id: { $in: data.reportIds } }, { clusterId: alert._id });

  const payload = presentAlert(alert);
  if (io) {
    io.emit(created ? 'epidemic:alert' : 'epidemic:alert:updated', payload);
    // Compatibilidad con el frontend/móvil anteriores (namespace /radar).
    io.of('/radar').emit('epidemiological-alert', {
      ...payload,
      count: payload.reportCount,
      windowHours: rule.windowHours,
      similarityThreshold: rule.minSimilarity,
      issuedAt: payload.updatedAt,
    });
  }
  // Conector de avisos: comités de la parroquia (no bloquea la respuesta al ciudadano).
  const escalated = !created && previousSeverity === 'PREVENTIVA' && alert.severity === 'ALTA';
  if (created || escalated) {
    const pending = notifyAlert(alert, { event: created ? 'ALERTA_CREADA' : 'ALERTA_ESCALADA', io }).catch((err) =>
      console.error('[avisos] no se pudo notificar la alerta:', err?.message),
    );
    if (awaitNotifications) await pending;
  }
  return { report, alert, created, clusterSize: reportCount };
}

/** Estadísticas públicas de las últimas 24 h (agregadas, sin datos individuales). */
export async function reportStats(now = new Date()) {
  const since = new Date(now.getTime() - 24 * 3600 * 1000);
  const [byParish, byCategory, activeAlerts] = await Promise.all([
    CommunityReport.aggregate([{ $match: { createdAt: { $gte: since } } }, { $group: { _id: '$parish', count: { $sum: 1 } } }]),
    CommunityReport.aggregate([{ $match: { createdAt: { $gte: since } } }, { $group: { _id: '$symptomCategory', count: { $sum: 1 } } }]),
    EpidemicAlert.countDocuments({ status: true, alertState: { $in: ['ACTIVA', 'EN_SEGUIMIENTO'] } }),
  ]);
  const toObj = (rows) => Object.fromEntries(rows.map((r) => [r._id, r.count]));
  return {
    windowHours: 24,
    total: byCategory.reduce((acc, r) => acc + r.count, 0),
    byParish: toObj(byParish),
    byCategory: toObj(byCategory),
    activeAlerts,
    rule: radarRule(),
    disclaimer: DISCLAIMER,
  };
}
