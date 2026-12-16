/**
 * RedFlagAgent — se ejecuta SIEMPRE primero, antes del enrutador, del RAG,
 * del LLM y de cualquier escritura en base de datos. Es 100 % determinista.
 * Un falso positivo solo envía a alguien a atención; un falso negativo puede costar una vida.
 */
import { normalize } from '../../../helpers/text.js';
import { RED_FLAGS } from '../config/red-flags.js';
import { REFERENCE_HOSPITAL, emergencyContacts } from '../config/ethics.js';

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const COMPILED = RED_FLAGS.map((flag) => ({
  id: flag.id,
  label: flag.label,
  matchers: [
    ...(flag.phrases ?? []).map((p) => new RegExp(`\\b${escape(p)}`)),
    ...(flag.patterns ?? []),
  ],
}));

/** @returns {{id:string,label:string}[]} banderas rojas detectadas */
export function detectRedFlags(text) {
  const n = normalize(text);
  if (!n) return [];
  return COMPILED.filter((f) => f.matchers.some((re) => re.test(n))).map(({ id, label }) => ({ id, label }));
}

/** Mensaje de emergencia (no depende del LLM). */
export function emergencyMessage(flags, center) {
  const signs = flags.map((f) => f.label.toLowerCase()).join('; ');
  const suicide = flags.some((f) => f.id === 'RIESGO_SUICIDA');
  const lines = [
    `⚠️ Lo que describes (${signs}) puede ser una emergencia.`,
    `Acude AHORA a la emergencia del ${REFERENCE_HOSPITAL} o llama al ${emergencyContacts()}.`,
  ];
  if (center && !center.name.includes('Van Grieken')) {
    const dist = center.distanceMeters !== undefined ? ` (a unos ${(center.distanceMeters / 1000).toFixed(1)} km)` : '';
    lines.push(`El centro con emergencia más cercano a tu ubicación es: ${center.name}${dist}.`);
  }
  if (suicide) {
    lines.push('No estás solo o sola: busca ya a alguien de confianza que te acompañe mientras recibes ayuda.');
  }
  lines.push('No esperes una respuesta en línea ni te automediques.');
  return lines.join(' ');
}
