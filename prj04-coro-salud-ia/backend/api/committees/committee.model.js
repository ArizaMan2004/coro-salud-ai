import mongoose from 'mongoose';
import { PARISHES } from '../../helpers/geo.js';

/** Canales de aviso. REGISTRO solo deja constancia en la bandeja (útil para demos y pruebas). */
export const CHANNELS = ['TELEGRAM', 'EMAIL', 'WEBHOOK', 'REGISTRO'];

const contactSchema = new mongoose.Schema(
  {
    channel: { type: String, enum: CHANNELS, required: true },
    // chat_id de Telegram, correo o URL del webhook. Solo lo ve la administración.
    target: { type: String, required: true, trim: true, maxlength: 300 },
    label: { type: String, trim: true, maxlength: 80 },
  },
  { _id: false },
);

/** Comité de salud comunitario que recibe los avisos de una o varias parroquias. */
const committeeSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    parishes: { type: [{ type: String, enum: PARISHES }], validate: (v) => v.length > 0 },
    contacts: { type: [contactSchema], validate: (v) => v.length > 0 },
    // Qué tipos de aviso quiere recibir.
    subscriptions: {
      type: [{ type: String, enum: ['ALERTA', 'JORNADA', 'AVISO'] }],
      default: ['ALERTA', 'JORNADA', 'AVISO'],
    },
    // Borrado lógico: un comité dado de baja queda con status=false y no recibe avisos.
    status: { type: Boolean, default: true, index: true },
    isDemoData: { type: Boolean, default: false },
  },
  { timestamps: true, collection: 'committees' },
);

committeeSchema.index({ parishes: 1, status: 1 });

/** Oculta el destino (correo, chat, URL) salvo para administración. */
export function maskTarget(channel, target) {
  if (channel === 'EMAIL') return target.replace(/^(.).*(@.*)$/, '$1***$2');
  if (channel === 'WEBHOOK') {
    try {
      return `${new URL(target).host}/…`;
    } catch {
      return '***';
    }
  }
  if (channel === 'TELEGRAM') return `***${target.slice(-3)}`;
  return target;
}

export function presentCommittee(c, { full = false } = {}) {
  return {
    id: String(c._id),
    name: c.name,
    parishes: c.parishes,
    subscriptions: c.subscriptions,
    status: c.status !== false,
    isDemoData: Boolean(c.isDemoData),
    contacts: c.contacts.map((k) => ({
      channel: k.channel,
      label: k.label,
      target: full ? k.target : maskTarget(k.channel, k.target),
    })),
  };
}

export const Committee = mongoose.model('Committee', committeeSchema);
