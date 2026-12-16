import mongoose from 'mongoose';

/**
 * Auditoría del motor multi-agente. NO guarda el texto del ciudadano ni la
 * respuesta: solo metadatos para medir calidad, latencia y bloqueos éticos.
 */
const dispatchLogSchema = new mongoose.Schema({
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
  createdAt: { type: Date, default: Date.now, expires: 90 * 24 * 3600 },
});

export const DispatchLog = mongoose.model('DispatchLog', dispatchLogSchema);
