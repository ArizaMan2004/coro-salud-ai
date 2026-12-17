/**
 * ADUANA ZOD del motor multi-agente.
 *  - DispatchInputSchema: lo que acepta POST /api/ai/dispatch.
 *  - DispatchOutputSchema: TODA respuesta pasa por aquí antes de salir. Si el texto
 *    viola las reglas éticas (dosis, fármacos, diagnóstico) o falta el descargo,
 *    la validación falla y el orquestador entrega una respuesta segura.
 */
import { z } from 'zod';
import { LatLngSchema } from '../../helpers/geo.js';
import { DISCLAIMER, findEthicsViolations } from './config/ethics.js';
import { INTENTS } from './agents/routerAgent.js';
import { AGE_RANGES } from '../epidemic-alerts/epidemic.models.js';

export const DispatchInputSchema = z.object({
  message: z.string().trim().min(2, 'Escribe tu consulta').max(1000, 'El mensaje es muy largo (máximo 1000 caracteres)'),
  location: LatLngSchema.optional(),
  intentHint: z.enum(INTENTS).optional(),
  ageRange: z.enum(AGE_RANGES).optional(),
});

const CenterSchema = z.object({
  ambulatoryId: z.string(),
  name: z.string(),
  type: z.string(),
  distanceMeters: z.number().optional(),
  openNow: z.boolean(),
  activeGuards: z.array(z.string()),
  possiblyOutdated: z.boolean(),
});

const SupplyResultSchema = z.object({
  supply: z.string(),
  stockState: z.enum(['DISPONIBLE', 'BAJO', 'AGOTADO']),
  requiresPrescription: z.boolean(),
  center: z.string(),
  ambulatoryId: z.string(),
  distanceMeters: z.number().optional(),
});

export const DispatchOutputSchema = z
  .object({
    intent: z.enum([...INTENTS, 'EMERGENCIA']),
    message: z.string().min(1).max(3000),
    redFlag: z.boolean(),
    redFlags: z.array(z.object({ id: z.string(), label: z.string() })),
    recommendedCenters: z.array(CenterSchema).max(10),
    supplies: z.array(SupplyResultSchema).max(20),
    sources: z.array(z.object({ documentId: z.string(), title: z.string(), source: z.string(), isDemo: z.boolean() })).max(10),
    needsLocation: z.boolean(),
    alert: z.unknown().nullable(),
    disclaimer: z.literal(DISCLAIMER),
    mode: z.enum(['local', 'anthropic']),
  })
  .superRefine((out, ctx) => {
    for (const v of findEthicsViolations(out.message)) {
      ctx.addIssue({ code: 'custom', path: ['message'], message: `Regla ética violada: ${v.label}`, params: { ruleId: v.id } });
    }
    if (out.intent === 'EMERGENCIA' && !out.redFlag) {
      ctx.addIssue({ code: 'custom', path: ['redFlag'], message: 'Una emergencia debe marcar redFlag' });
    }
  });
