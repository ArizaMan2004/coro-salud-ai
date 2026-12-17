import mongoose from 'mongoose';
import { PARISHES } from '../../helpers/geo.js';

export const SYMPTOM_CATEGORIES = ['FEBRIL', 'GASTROINTESTINAL', 'RESPIRATORIO', 'ERUPTIVO', 'OTRO'];
export const AGE_RANGES = ['0-4', '5-14', '15-29', '30-59', '60+', 'NO_INDICA'];
export const ALERT_STATES = ['ACTIVA', 'EN_SEGUIMIENTO', 'CERRADA', 'DESCARTADA'];

/**
 * Días que un reporte individual queda activo. Luego cronjobs/retention.cron.js lo
 * archiva (status=false) y le quita el vector y los conceptos: minimización de datos
 * sin borrado físico.
 */
export const REPORT_TTL_DAYS = 7;

const pointSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ['Point'], default: 'Point', required: true },
    coordinates: { type: [Number], required: true },
  },
  { _id: false },
);

/**
 * Reporte comunitario ANÓNIMO.
 * Por privacidad NO se guarda el texto del ciudadano: solo conceptos clínicos
 * extraídos, el vector, la categoría y una ubicación redondeada (~100 m).
 */
const communityReportSchema = new mongoose.Schema(
  {
  symptomCategory: { type: String, enum: SYMPTOM_CATEGORIES, required: true },
  concepts: [{ type: String }],
  embedding: { type: [Number] },
  embeddingModel: { type: String, required: true },
  location: { type: pointSchema, required: true },
  parish: { type: String, enum: PARISHES, required: true },
  ageRange: { type: String, enum: AGE_RANGES, default: 'NO_INDICA' },
  affectedCount: { type: Number, min: 1, max: 20, default: 1 },
  source: { type: String, enum: ['WEB', 'MOVIL', 'ORIENTADOR'], default: 'WEB' },
  clusterId: { type: mongoose.Schema.Types.ObjectId, ref: 'EpidemicAlert' },
  status: { type: Boolean, default: true, index: true },
  },
  { timestamps: true, collection: 'communityReports' },
);
communityReportSchema.index({ location: '2dsphere' });
communityReportSchema.index({ symptomCategory: 1, createdAt: -1 });

export const CommunityReport = mongoose.model('CommunityReport', communityReportSchema);

const alertHistorySchema = new mongoose.Schema(
  {
    alertState: { type: String, enum: ALERT_STATES, required: true },
    note: { type: String, maxlength: 500 },
    by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    at: { type: Date, default: Date.now },
  },
  { _id: false },
);

const epidemicAlertSchema = new mongoose.Schema(
  {
    symptomCategory: { type: String, enum: SYMPTOM_CATEGORIES, required: true },
    centroid: { type: pointSchema, required: true },
    radiusMeters: { type: Number, required: true },
    reportIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'CommunityReport' }],
    reportCount: { type: Number, required: true, min: 1 },
    affectedEstimate: { type: Number, default: 0 },
    avgSimilarity: { type: Number, min: 0, max: 1 },
    topConcepts: [{ type: String }],
    parish: { type: String, enum: PARISHES, required: true },
    severity: { type: String, enum: ['PREVENTIVA', 'ALTA'], default: 'PREVENTIVA' },
    alertState: { type: String, enum: ALERT_STATES, default: 'ACTIVA' },
    windowStart: { type: Date, required: true },
    windowEnd: { type: Date, required: true },
    handledBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    history: [alertHistorySchema],
    // Borrado lógico (política de la cátedra): nunca se elimina físicamente.
    status: { type: Boolean, default: true, index: true },
  },
  { timestamps: true, collection: 'epidemicAlerts' },
);
epidemicAlertSchema.index({ centroid: '2dsphere' });
epidemicAlertSchema.index({ alertState: 1, symptomCategory: 1 });

export const EpidemicAlert = mongoose.model('EpidemicAlert', epidemicAlertSchema);
