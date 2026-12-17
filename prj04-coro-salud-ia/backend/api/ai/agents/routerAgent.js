/**
 * RouterAgent — clasifica la intención del mensaje y extrae entidades.
 * Implementación local determinista; si AI_PROVIDER=anthropic se intenta primero
 * con Claude y, ante cualquier fallo o salida inválida, se usa esta versión.
 * Nunca responde al ciudadano directamente.
 */
import { z } from 'zod';
import { normalize } from '../../../helpers/text.js';
import { extractConcepts } from '../rag/concepts.js';
import { SPECIALTIES } from '../../ambulatories/ambulatory.model.js';
import { PROTOCOL_CATEGORIES } from '../protocol.model.js';

export const INTENTS = ['ORIENTACION_SINTOMAS', 'BUSCAR_CENTRO', 'BUSCAR_INSUMO', 'REPORTAR_SINTOMAS', 'FUERA_DE_ALCANCE'];

export const RouteSchema = z.object({
  intent: z.enum(INTENTS),
  specialty: z.enum(SPECIALTIES).nullable().default(null),
  supplyQuery: z.string().max(80).nullable().default(null),
  protocolCategories: z.array(z.enum(PROTOCOL_CATEGORIES)).max(4).default([]),
});

const SYMPTOM_CONCEPTS = new Set([
  'fiebre', 'escalofrios', 'cefalea', 'dolor_ocular', 'mialgia', 'erupcion', 'picazon', 'diarrea', 'vomito', 'nausea',
  'dolor_abdominal', 'deshidratacion', 'tos', 'congestion', 'dolor_garganta', 'disnea', 'malestar', 'herida', 'mordedura',
  'hinchazon',
]);

/**
 * Preguntas informativas sobre vacunación o embarazo ("¿cuándo vacuno a mi bebé?", "¿cada cuánto voy a
 * control?"): se responden con los protocolos (RAG). Si preguntan dónde o si hay, se busca centro o insumo.
 */
const PREVENTIVE_QUESTION =
  /\b(cuando|cada cuanto|cuantas|cuantos|cuales|que vacunas?|toca\w*|atrasad\w*|se (le|me) paso|perdi\w*|tarjeta|carnet|esquema|es seguro|es normal|puedo|puede|debo|deberia|hay que|que hago|como|cuidad\w*|comer|alimenta\w*|examen\w*|control\w*|reaccion\w*|despues de la vacuna|semanas?|meses)\b/;
const AVAILABILITY_WORDS =
  /\b(donde|consigo|conseguir|disponible\w*|tienen|abierto\w*|cerca|cercano|horario\w*|quedan|hay vacunas?|ambulatorio\w*|cdi|hospital\w*|vacunatorio\w*)\b/;

const SUPPLY_WORDS = /\b(vacuna\w*|toxoide|suero\w*|antiofidico|nebuliz\w*|medicamento\w*|insulina|antibiotico\w*|jeringa\w*|gasa\w*|insumo\w*|sales de rehidratacion|kit de curacion)\b/;
const CENTER_WORDS = /\b(ambulatorio\w*|cdi|hospital\w*|centro de salud|clinica|medicatura|guardia\w*|pediatra|consulta|abierto\w*|atienden|atiende|cerca de mi|mas cercano|donde (queda|esta|puedo ir|me atienden))\b/;
const REPORT_WORDS = /\b(reportar|reporte|denunciar|avisar|varios vecinos|mis vecinos|en mi (comunidad|sector|barrio|calle|urbanizacion)|en la comunidad|muchos casos|varios casos|brote|toda la cuadra|en mi casa todos|todos en mi casa)\b/;
const SYMPTOM_WORDS = /\b(me duele|le duele|tengo|tiene|siento|sintomas?|malestar|dolor|me siento|se siente|esta enfermo|esta enferma)\b/;

/** Especialidad sugerida por palabras clave. */
export function detectSpecialty(n) {
  if (/\b(embarazada|embarazo|prenatal|gestante|encinta)\b/.test(n)) return 'CONTROL_PRENATAL';
  if (/\b(vacuna\w*|toxoide|vacunar|inmunizacion)\b/.test(n)) return 'VACUNACION';
  if (/\b(nebuliz\w*|asma|silbido en el pecho)\b/.test(n)) return 'NEBULIZACION';
  if (/\b(nino|nina|ninos|bebe|hijo|hija|pediatr\w*|lactante|recien nacido)\b/.test(n)) return 'PEDIATRIA';
  if (/\b(muela|diente|dientes|odontolog\w*|dentista|encia)\b/.test(n)) return 'ODONTOLOGIA';
  if (/\b(fractura|hueso roto|esguince|torcedura|luxacion)\b/.test(n)) return 'TRAUMATOLOGIA';
  if (/\b(laboratorio|examen de sangre|examenes|hematologia)\b/.test(n)) return 'LABORATORIO';
  return null;
}

/** Categorías de protocolo relevantes para prefiltrar el RAG. */
export function detectProtocolCategories(concepts, n) {
  const cats = new Set();
  if (concepts.some((c) => ['fiebre', 'escalofrios', 'cefalea', 'dolor_ocular', 'mialgia', 'erupcion'].includes(c))) cats.add('ENFERMEDADES_VECTORIALES');
  if (concepts.some((c) => ['diarrea', 'vomito', 'nausea', 'dolor_abdominal', 'deshidratacion'].includes(c))) cats.add('GASTROINTESTINAL');
  if (concepts.some((c) => ['tos', 'congestion', 'dolor_garganta', 'disnea', 'nebulizacion'].includes(c))) cats.add('RESPIRATORIO');
  if (concepts.includes('ninos')) cats.add('PEDIATRIA');
  if (concepts.includes('embarazo')) cats.add('MATERNO_INFANTIL');
  if (concepts.includes('vacuna')) cats.add('VACUNACION');
  if (concepts.includes('mordedura') || /\b(culebra|serpiente|alacran|escorpion)\b/.test(n)) cats.add('ACCIDENTES_OFIDICOS');
  if (/\b(diabetes|diabetico|hipertension|tension alta|presion alta|cronico)\b/.test(n)) cats.add('CRONICOS');
  return [...cats].slice(0, 4);
}

/** Extrae el término de insumo buscado (texto corto para el buscador). */
function extractSupplyQuery(n) {
  const m = n.match(/\b(vacuna[s]? (contra |de |del |para )?\w+|toxoide \w+|suero \w+|suero|antiofidico|nebulizacion\w*|insulina|vacuna\w*|toxoide)\b/);
  return m ? m[0].slice(0, 80) : null;
}

/** Clasificación local determinista. */
export function routeLocal(message, { intentHint } = {}) {
  const n = normalize(message);
  const concepts = extractConcepts(n);
  const hasSymptoms = concepts.some((c) => SYMPTOM_CONCEPTS.has(c)) || SYMPTOM_WORDS.test(n);
  const specialty = detectSpecialty(n);
  const protocolCategories = detectProtocolCategories(concepts, n);

  let intent;
  if (intentHint) intent = intentHint;
  else if (REPORT_WORDS.test(n) && hasSymptoms) intent = 'REPORTAR_SINTOMAS';
  else if ((concepts.includes('vacuna') || concepts.includes('embarazo')) && PREVENTIVE_QUESTION.test(n) && !AVAILABILITY_WORDS.test(n)) {
    intent = 'ORIENTACION_SINTOMAS';
  }
  else if (SUPPLY_WORDS.test(n) && !(hasSymptoms && !/\b(donde|hay|consigo|disponible|tienen)\b/.test(n))) intent = 'BUSCAR_INSUMO';
  else if (hasSymptoms) intent = 'ORIENTACION_SINTOMAS';
  else if (CENTER_WORDS.test(n) || specialty) intent = 'BUSCAR_CENTRO';
  else intent = 'FUERA_DE_ALCANCE';

  return RouteSchema.parse({
    intent,
    specialty,
    supplyQuery: intent === 'BUSCAR_INSUMO' ? extractSupplyQuery(n) ?? n.slice(0, 80) : null,
    protocolCategories,
  });
}
