import mongoose from 'mongoose';
import { CHANNELS } from '../committees/committee.model.js';

export const NOTIFICATION_KINDS = ['ALERTA', 'JORNADA', 'AVISO'];
export const NOTIFICATION_STATES = ['PENDIENTE', 'ENVIADO', 'SIMULADO', 'FALLIDO'];

/**
 * Bandeja de salida del conector de avisos. Cada documento es un envío a un
 * contacto de un comité. Solo contiene información agregada (nunca textos
 * de ciudadanos), según MCP_External_Connectors.md regla 4.
 */
const notificationSchema = new mongoose.Schema(
  {
    kind: { type: String, enum: NOTIFICATION_KINDS, required: true },
    event: { type: String, required: true, maxlength: 60 }, // p. ej. ALERTA_CREADA, JORNADA_PROGRAMADA
    refId: { type: mongoose.Schema.Types.ObjectId }, // alerta o jornada de origen
    committeeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Committee', required: true },
    committeeName: String,
    parishes: [{ type: String }],
    channel: { type: String, enum: CHANNELS, required: true },
    contactIndex: { type: Number, required: true }, // posición del contacto dentro del comité
    targetMasked: String,
    title: { type: String, required: true, maxlength: 200 },
    message: { type: String, required: true, maxlength: 4000 },
    notificationState: { type: String, enum: NOTIFICATION_STATES, default: 'PENDIENTE' },
    attempts: { type: Number, default: 0 },
    lastError: { type: String, maxlength: 300 },
    sentAt: Date,
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    // Se archiva (status=false) a los 180 días en cronjobs/retention.cron.js.
    status: { type: Boolean, default: true, index: true },
  },
  { timestamps: true, collection: 'notifications' },
);

// Un mismo evento no se envía dos veces al mismo contacto de un comité.
notificationSchema.index({ event: 1, refId: 1, committeeId: 1, contactIndex: 1 }, { unique: true, partialFilterExpression: { refId: { $exists: true } } });
notificationSchema.index({ notificationState: 1, createdAt: -1 });

export const NOTIFICATION_RETENTION_DAYS = 180;

export const Notification = mongoose.model('Notification', notificationSchema);

export const presentNotification = (n) => ({
  id: String(n._id),
  kind: n.kind,
  event: n.event,
  refId: n.refId ? String(n.refId) : null,
  committeeId: String(n.committeeId),
  committeeName: n.committeeName,
  parishes: n.parishes,
  channel: n.channel,
  target: n.targetMasked,
  title: n.title,
  message: n.message,
  notificationState: n.notificationState,
  attempts: n.attempts,
  lastError: n.lastError,
  sentAt: n.sentAt,
  createdAt: n.createdAt,
});
