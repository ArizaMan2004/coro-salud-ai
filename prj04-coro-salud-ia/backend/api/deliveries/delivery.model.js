import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { env } from '../../config/env.js';

export const DELIVERY_STATES = ['VALIDA', 'ANULADA'];

/** Alfabeto sin caracteres confundibles (0/O, 1/I/L). */
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

/** Código de 12 caracteres (~59 bits): imposible de adivinar en la práctica. */
export function newDeliveryCode() {
  const bytes = crypto.randomBytes(12);
  return Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join('');
}

/** Contenido del QR: URL pública de verificación (la abre cualquier cámara o la app). */
export const qrPayloadFor = (code) => `${env.PUBLIC_BASE_URL}/verificar/${code}`;

/** Extrae el código desde una URL de verificación, un "CORO-ENT-XXXX" o el código suelto. */
export function parseDeliveryCode(raw) {
  const text = String(raw ?? '').trim().toUpperCase();
  const match = text.match(/(?:VERIFICAR\/|CORO-ENT-)?([A-HJ-NP-Z2-9]{12})\/?$/);
  return match ? match[1] : null;
}

/**
 * Comprobante de entrega de un insumo. NO guarda datos de la persona que lo
 * recibe: solo qué se entregó, cuánto, dónde y cuándo (privacidad).
 */
const deliverySchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true },
    ambulatoryId: { type: mongoose.Schema.Types.ObjectId, ref: 'Ambulatory', required: true, index: true },
    supplyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Supply', required: true },
    quantity: { type: Number, required: true, min: 1, max: 1000 },
    notes: { type: String, trim: true, maxlength: 200 },
    deliveryState: { type: String, enum: DELIVERY_STATES, default: 'VALIDA' },
    voidReason: { type: String, trim: true, maxlength: 200 },
    deliveredAt: { type: Date, default: Date.now },
    deliveredBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    verifications: { type: Number, default: 0 },
    lastVerifiedAt: Date,
    // Borrado lógico (política de la cátedra): nunca se elimina físicamente.
    status: { type: Boolean, default: true, index: true },
  },
  { timestamps: true, collection: 'deliveries' },
);

export const Delivery = mongoose.model('Delivery', deliverySchema);
