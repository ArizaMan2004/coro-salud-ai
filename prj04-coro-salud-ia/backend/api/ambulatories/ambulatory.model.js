import mongoose from 'mongoose';
import { PARISHES } from '../../helpers/geo.js';

export const CENTER_TYPES = ['AMBULATORIO_TIPO_I', 'AMBULATORIO_TIPO_II', 'AMBULATORIO_TIPO_III', 'CDI', 'HOSPITAL'];
export const SPECIALTIES = [
  'MEDICINA_GENERAL',
  'PEDIATRIA',
  'GINECO_OBSTETRICIA',
  'TRAUMATOLOGIA',
  'EMERGENCIA',
  'NEBULIZACION',
  'VACUNACION',
  'CONTROL_PRENATAL',
  'ODONTOLOGIA',
  'LABORATORIO',
];
export const GUARD_STATES = ['ACTIVA', 'PROGRAMADA', 'SUSPENDIDA'];

/** Horas sin actualizar tras las cuales la UI marca el dato como posiblemente desactualizado. */
export const STALE_AFTER_HOURS = 24;

const pointSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ['Point'], required: true, default: 'Point' },
    coordinates: { type: [Number], required: true }, // [lng, lat]
  },
  { _id: false },
);

const guardSchema = new mongoose.Schema({
  specialty: { type: String, enum: SPECIALTIES, required: true },
  startsAt: { type: Date, required: true },
  endsAt: {
    type: Date,
    required: true,
    validate: {
      validator(v) {
        return !this.startsAt || v > this.startsAt;
      },
      message: 'La guardia debe terminar después de empezar',
    },
  },
  guardState: { type: String, enum: GUARD_STATES, default: 'ACTIVA' },
  notes: { type: String, maxlength: 200 },
  status: { type: Boolean, default: true },
}, { timestamps: true });

const hoursSchema = new mongoose.Schema(
  {
    day: { type: Number, min: 0, max: 6, required: true }, // 0 = domingo
    open: { type: String, match: /^([01]\d|2[0-3]):[0-5]\d$/, required: true },
    close: { type: String, match: /^([01]\d|2[0-3]):[0-5]\d$/, required: true },
  },
  { _id: false },
);

const ambulatorySchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    name: { type: String, required: true, trim: true, maxlength: 150 },
    type: { type: String, enum: CENTER_TYPES, required: true },
    municipality: { type: String, enum: ['MIRANDA', 'COLINA'], required: true },
    parish: { type: String, enum: PARISHES, required: true },
    address: { type: String, trim: true, maxlength: 250 },
    location: { type: pointSchema, required: true },
    phone: { type: String, trim: true, maxlength: 30 },
    services: [{ type: String, enum: SPECIALTIES }],
    openingHours: [hoursSchema],
    guards: [guardSchema],
    // Borrado lógico: un centro cerrado pasa a status=false y deja de mostrarse.
    status: { type: Boolean, default: true, index: true },
    isDemoData: { type: Boolean, default: false },
    lastReportedAt: { type: Date, default: Date.now },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true, collection: 'ambulatories' },
);

ambulatorySchema.index({ location: '2dsphere' });
ambulatorySchema.index({ parish: 1, type: 1 });

/** ¿El centro está dentro de su horario en la fecha dada? (hora local de Venezuela, UTC-4). */
export function isWithinOpeningHours(openingHours = [], at = new Date()) {
  const local = new Date(at.getTime() - 4 * 60 * 60 * 1000);
  const day = local.getUTCDay();
  const minutes = local.getUTCHours() * 60 + local.getUTCMinutes();
  const toMin = (hhmm) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));
  return openingHours.some((h) => h.day === day && minutes >= toMin(h.open) && minutes <= toMin(h.close));
}

/** Guardias abiertas ahora mismo. */
export const openGuards = (guards = [], at = new Date()) =>
  guards.filter((g) => g.status !== false && g.guardState === 'ACTIVA' && g.startsAt <= at && at < g.endsAt);

/** Representación pública de un centro, con estado calculado. */
export function presentAmbulatory(doc, { distanceMeters, at = new Date() } = {}) {
  const a = typeof doc.toObject === 'function' ? doc.toObject() : doc;
  const activeGuards = openGuards(a.guards, at);
  const hoursOpen = isWithinOpeningHours(a.openingHours, at);
  const lastReportedAt = a.lastReportedAt ? new Date(a.lastReportedAt) : null;
  return {
    id: String(a._id),
    code: a.code,
    name: a.name,
    type: a.type,
    municipality: a.municipality,
    parish: a.parish,
    address: a.address,
    phone: a.phone,
    location: { lat: a.location.coordinates[1], lng: a.location.coordinates[0] },
    services: a.services,
    openingHours: a.openingHours,
    status: a.status !== false,
    openNow: Boolean(a.status !== false && (hoursOpen || activeGuards.length > 0)),
    withinOpeningHours: Boolean(a.status !== false && hoursOpen),
    activeGuards: activeGuards.map((g) => ({
      id: String(g._id),
      specialty: g.specialty,
      startsAt: g.startsAt,
      endsAt: g.endsAt,
      notes: g.notes,
    })),
    lastReportedAt,
    possiblyOutdated: !lastReportedAt || at - lastReportedAt > STALE_AFTER_HOURS * 3600 * 1000,
    isDemoData: Boolean(a.isDemoData),
    ...(distanceMeters !== undefined && { distanceMeters: Math.round(distanceMeters) }),
  };
}

export const Ambulatory = mongoose.model('Ambulatory', ambulatorySchema);
