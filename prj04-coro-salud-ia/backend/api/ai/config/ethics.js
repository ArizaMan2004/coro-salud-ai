/**
 * REGLAS ÉTICAS INMUTABLES (context/system_context.md §6).
 * Se aplican en código: el esquema Zod de salida usa findEthicsViolations()
 * y rechaza cualquier respuesta que las incumpla, venga del LLM o de plantillas.
 */
import { normalize } from '../../../helpers/text.js';

export const DISCLAIMER =
  'Esta información es orientativa y no sustituye la evaluación de un profesional de la salud. ' +
  'No diagnosticamos ni recetamos medicamentos. Si los síntomas empeoran, acude al centro de salud más cercano.';

/** Contactos de emergencia locales (configurable con LOCAL_EMERGENCY_CONTACTS). */
export const emergencyContacts = () => process.env.LOCAL_EMERGENCY_CONTACTS?.trim() || '911 y 171';
export const REFERENCE_HOSPITAL = 'Hospital Universitario Dr. Alfredo Van Grieken';

/** Fármacos y términos de medicación frecuentes (texto normalizado, sin acentos). */
const MEDICATION_TERMS = [
  'paracetamol', 'acetaminofen', 'ibuprofeno', 'aspirina', 'acido acetilsalicilico', 'diclofenac', 'diclofenaco',
  'naproxeno', 'dipirona', 'metamizol', 'amoxicilina', 'azitromicina', 'ciprofloxacina', 'cefalexina',
  'penicilina', 'metronidazol', 'loratadina', 'cetirizina', 'salbutamol', 'prednisona', 'dexametasona',
  'omeprazol', 'ranitidina', 'loperamida', 'insulina', 'metformina', 'losartan', 'enalapril', 'captopril',
  'antibiotico', 'antibioticos', 'antiinflamatorio', 'analgesico', 'pastilla', 'pastillas', 'jarabe',
  'medicamento', 'medicamentos', 'remedio', 'remedios', 'tableta', 'tabletas', 'capsula', 'capsulas',
  'inyeccion', 'ampolla',
];

const MED = MEDICATION_TERMS.join('|');

/** Patrones prohibidos sobre texto normalizado. */
export const PROHIBITED_PATTERNS = [
  {
    id: 'DOSIS',
    label: 'Indica una dosis de medicamento',
    re: /\b\d+([.,]\d+)?\s?(mg|mcg|ug|ml|cc|ui|g|gr|gramos?|miligramos?|gotas?|tabletas?|comprimidos?|capsulas?|cucharadas?|cucharaditas?|sobres?|ampollas?|inhalaciones?|puff)\b/,
  },
  {
    id: 'FRECUENCIA',
    label: 'Indica una frecuencia de administración',
    re: /\b(cada\s+\d+\s+(horas?|hrs?|h)|\d+\s+veces\s+(al|por)\s+dia|cada\s+(ocho|seis|doce|cuatro)\s+horas)\b/,
  },
  {
    id: 'INDICACION_FARMACO',
    label: 'Indica tomar/administrar un medicamento',
    re: new RegExp(
      `\\b(tome|tomar|tomese|tomate|toma|administre|administrar|administrele|inyecte|inyectar|aplique|aplicar|aplicarse|consuma|consumir|dele|darle|use|usar|utilice|recomiendo|recomendamos|le receto|receto|prescribo)\\b[^.]{0,60}\\b(${MED})\\b`,
    ),
  },
  {
    id: 'SUSPENDER_TRATAMIENTO',
    label: 'Recomienda suspender o cambiar un tratamiento',
    // La negación ("no deben suspender ni modificar un tratamiento") es un consejo seguro y no cuenta.
    re: new RegExp(
      `(?<!\\bno (?:debe|deben|debes|debo|hay que|se debe|conviene) )(?<!\\bni )\\b(suspenda|suspender|deje de tomar|deja de tomar|cambie|aumente|disminuya|duplique)\\b[^.]{0,40}\\b(${MED}|tratamiento|dosis)\\b`,
    ),
  },
  {
    id: 'DIAGNOSTICO',
    label: 'Emite un diagnóstico definitivo',
    re: /\b(usted tiene|tu tienes|tienes un caso de|su diagnostico es|el diagnostico es|padece de|usted padece|definitivamente es|seguro que es|seguramente es|seguramente tienes|se trata de un caso de|lo que tienes es)\b/,
  },
];

/** Devuelve la lista de violaciones éticas encontradas en un texto (vacía si es seguro). */
export function findEthicsViolations(text) {
  const n = normalize(text);
  return PROHIBITED_PATTERNS.filter((p) => p.re.test(n)).map(({ id, label }) => ({ id, label }));
}

/** Respuesta segura de respaldo cuando una salida es bloqueada. */
export const safeFallbackMessage = () =>
  'Para tu seguridad no podemos darte indicaciones sobre medicamentos ni un diagnóstico. ' +
  'Te recomendamos acudir al ambulatorio más cercano para que un profesional te evalúe. ' +
  `Si presentas signos de alarma, ve de inmediato a la emergencia o llama al ${emergencyContacts()}.`;
