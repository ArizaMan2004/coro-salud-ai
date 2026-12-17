import mongoose from 'mongoose';

/**
 * Auditoría del motor multi-agente. NO guarda el texto del ciudadano ni la
 * respuesta: solo metadatos para medir calidad, latencia y bloqueos éticos.
 */
const dispatchLogSchema = new mongoose.Schema(
  {
  intent: { type: String, required: true },
  agents: [{ type: String }],
  mode: { type: String, enum: ['local', 'anthropic'] },
  redFlagIds: [{ type: String }],
  chunkIds: [{ type: String }],
  hadLocation: Boolean,
  blockedByEthics: { type: Boolean, default: false },
  ethicsViolations: [{ type: String }],
  llmError: String,
  latencyMs: Number,
  // Costo de la llamada al proveedor de IA (0 en modo local).
  inputTokens: { type: Number, default: 0 },
  outputTokens: { type: Number, default: 0 },
  costUsd: { type: Number, default: 0 },
  // Se archiva (status=false) a los 90 días en cronjobs/retention.cron.js.
  status: { type: Boolean, default: true, index: true },
  },
  { timestamps: true, collection: 'dispatchLogs' },
);

export const LOG_RETENTION_DAYS = 90;

export const DispatchLog = mongoose.model('DispatchLog', dispatchLogSchema);
