/** Utilidades de texto en español: normalización y depuración de datos personales. */

/** minúsculas, sin acentos, sin signos; conserva la ñ como n. */
export function normalize(text) {
  return String(text ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const PII_PATTERNS = [
  // correos
  [/[\w.+-]+@[\w-]+\.[\w.-]+/g, '[correo]'],
  // teléfonos venezolanos (0414-1234567, +58 268 1234567, 04121234567...)
  [/(\+?58[\s-]?)?0?\d{3}[\s.-]?\d{3}[\s.-]?\d{2}[\s.-]?\d{2}/g, '[telefono]'],
  // cédulas: V-12345678, E 1234567, C.I. 12.345.678
  [/\b(?:[VEve][\s.-]?|c\.?\s?i\.?:?\s?)\d{1,2}\.?\d{3}\.?\d{3}\b/g, '[cedula]'],
  // números largos sueltos (6+ dígitos) que podrían ser documentos
  [/\b\d{6,}\b/g, '[numero]'],
  // "me llamo X Y" / "mi nombre es X"
  [/\b([Mm]e llamo|[Mm]i nombre es)\s+[A-ZÁÉÍÓÚÑ][a-záéíóúñ]+(\s+[A-ZÁÉÍÓÚÑ][a-záéíóúñ]+)?/g, '$1 [nombre]'],
];

/** Elimina datos personales evidentes antes de guardar texto ciudadano. */
export function stripPII(text) {
  let out = String(text ?? '');
  for (const [re, rep] of PII_PATTERNS) out = out.replace(re, rep);
  return out.trim();
}

/** Recorta un texto para logs (sin datos personales). */
export const summarize = (text, max = 80) => {
  const clean = stripPII(text);
  return clean.length > max ? `${clean.slice(0, max)}…` : clean;
};
