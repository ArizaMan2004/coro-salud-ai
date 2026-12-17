import { z } from 'zod';
import { CENTER_TYPES, GUARD_STATES, SPECIALTIES } from './ambulatory.model.js';
import { SUPPLY_CATEGORIES } from './supply.model.js';
import { GeoPointSchema, LatLngSchema, PARISHES, isInsideServiceArea } from '../../helpers/geo.js';
import { ObjectIdSchema } from '../../helpers/validate.js';

const boolQuery = z
  .enum(['true', 'false', '1', '0'])
  .transform((v) => v === 'true' || v === '1');

const optionalLatLng = z
  .object({
    lat: z.coerce.number().min(-90).max(90).optional(),
    lng: z.coerce.number().min(-180).max(180).optional(),
  })
  .refine((p) => (p.lat === undefined) === (p.lng === undefined), {
    message: 'Envía lat y lng juntos',
    path: ['lat'],
  })
  .refine((p) => p.lat === undefined || isInsideServiceArea(p.lat, p.lng), {
    message: 'La ubicación está fuera del área de servicio (Coro – La Vela).',
    path: ['lat'],
  });

export const ListQuerySchema = z
  .object({
    specialty: z.enum(SPECIALTIES).optional(),
    parish: z.enum(PARISHES).optional(),
    type: z.enum(CENTER_TYPES).optional(),
    openNow: boolQuery.optional(),
    maxDistance: z.coerce.number().int().min(100).max(50000).default(10000),
    limit: z.coerce.number().int().min(1).max(100).default(50),
  })
  .and(optionalLatLng);

export const NearestQuerySchema = LatLngSchema.and(
  z.object({
    specialty: z.enum(SPECIALTIES).optional(),
    limit: z.coerce.number().int().min(1).max(10).default(3),
  }),
);

const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Formato HH:mm');

export const CreateAmbulatorySchema = z.object({
  code: z.string().trim().min(3).max(40),
  name: z.string().trim().min(3).max(150),
  type: z.enum(CENTER_TYPES),
  municipality: z.enum(['MIRANDA', 'COLINA']),
  parish: z.enum(PARISHES),
  address: z.string().trim().max(250).optional(),
  location: GeoPointSchema,
  phone: z.string().trim().max(30).optional(),
  services: z.array(z.enum(SPECIALTIES)).default([]),
  openingHours: z.array(z.object({ day: z.number().int().min(0).max(6), open: hhmm, close: hhmm })).default([]),
  status: z.boolean().default(true),
});

export const UpdateAmbulatorySchema = CreateAmbulatorySchema.omit({ code: true })
  .partial()
  .refine((v) => Object.keys(v).length > 0, { message: 'No se envió ningún cambio' });

const GuardSchema = z
  .object({
    specialty: z.enum(SPECIALTIES),
    startsAt: z.coerce.date(),
    endsAt: z.coerce.date(),
    guardState: z.enum(GUARD_STATES).default('ACTIVA'),
    notes: z.string().trim().max(200).optional(),
  })
  .refine((g) => g.endsAt > g.startsAt, { message: 'La guardia debe terminar después de empezar', path: ['endsAt'] })
  .refine((g) => g.endsAt - g.startsAt <= 72 * 3600 * 1000, {
    message: 'Una guardia no puede durar más de 72 horas',
    path: ['endsAt'],
  });

/** Reemplaza la lista de guardias del centro (el coordinador publica su planificación). */
export const ReplaceGuardsSchema = z.object({ guards: z.array(GuardSchema).max(50) });

export const UpsertStockSchema = z.object({
  items: z
    .array(
      z.object({
        supplyId: ObjectIdSchema,
        quantity: z.number().int().min(0).max(1_000_000),
        lowStockThreshold: z.number().int().min(0).max(100_000).optional(),
        expiresAt: z.coerce.date().optional(),
      }),
    )
    .min(1)
    .max(200),
});

export const SupplySearchSchema = z
  .object({
    q: z.string().trim().min(2).max(80).optional(),
    supplyId: ObjectIdSchema.optional(),
    category: z.enum(SUPPLY_CATEGORIES).optional(),
    includeOutOfStock: boolQuery.default(false),
    maxDistance: z.coerce.number().int().min(100).max(50000).default(15000),
    limit: z.coerce.number().int().min(1).max(50).default(20),
  })
  .and(optionalLatLng)
  .refine((v) => v.q || v.supplyId || v.category, {
    message: 'Indica qué insumo buscas (q, supplyId o category)',
    path: ['q'],
  });

export const CreateSupplySchema = z.object({
  code: z.string().trim().min(3).max(40),
  name: z.string().trim().min(2).max(120),
  aliases: z.array(z.string().trim().min(2).max(60)).max(20).default([]),
  category: z.enum(SUPPLY_CATEGORIES),
  presentation: z.string().trim().max(60).optional(),
  requiresPrescription: z.boolean().default(false),
});
