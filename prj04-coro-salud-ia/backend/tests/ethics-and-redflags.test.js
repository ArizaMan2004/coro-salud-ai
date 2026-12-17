process.env.NODE_ENV = 'test';
import { test } from 'node:test';
import assert from 'node:assert/strict';

const { findEthicsViolations, DISCLAIMER } = await import('../api/ai/config/ethics.js');
const { detectRedFlags } = await import('../api/ai/agents/redFlagAgent.js');
const { DispatchOutputSchema } = await import('../api/ai/ai.schema.js');
const { stripPII } = await import('../helpers/text.js');
const { PROTOCOLS } = await import('../seed/data/protocols.js');

test('la aduana ética bloquea dosis, frecuencias, fármacos y diagnósticos', () => {
  const unsafe = [
    'Tome 500 mg de paracetamol',
    'Puedes darle ibuprofeno cada 8 horas',
    'Tómese 2 tabletas al día',
    'Administre amoxicilina por siete días',
    'Usted tiene dengue',
    'Su diagnóstico es una gastroenteritis',
    'Deje de tomar la insulina',
    'Te recomiendo un antibiótico',
  ];
  for (const text of unsafe) assert.ok(findEthicsViolations(text).length > 0, `debió bloquear: ${text}`);
});

test('la aduana ética deja pasar orientación segura', () => {
  const safe = [
    'Acude al ambulatorio más cercano para que te evalúen.',
    'Las personas con hipertensión no deben suspender ni modificar un tratamiento por cuenta propia.',
    'Hay insulina disponible en el CDI Coro; requiere orden médica para su entrega.',
    'Mantente hidratado y vigila la fiebre; si dura más de dos días, consulta.',
    'Usa ropa de manga larga y repelente autorizado según las indicaciones del personal de salud.',
  ];
  for (const text of safe) assert.deepEqual(findEthicsViolations(text), [], `no debió bloquear: ${text}`);
});

test('los protocolos de demostración no contienen texto prohibido', () => {
  for (const p of PROTOCOLS) assert.deepEqual(findEthicsViolations(p.text), [], p.title);
});

test('banderas rojas: detecta emergencias en lenguaje coloquial', () => {
  const cases = {
    'me duele mucho el pecho y el brazo izquierdo': 'DOLOR_TORACICO',
    'mi papá no puede respirar bien': 'DIFICULTAD_RESPIRATORIA',
    'a mi hijo le picó una culebra en el monte': 'MORDEDURA_SERPIENTE',
    'mi bebé de 2 meses tiene calentura': 'FIEBRE_LACTANTE',
    'estoy embarazada y estoy sangrando': 'EMERGENCIA_OBSTETRICA',
    'se me hinchó la cara y me duele la cabeza, estoy embarazada': 'SIGNOS_PREECLAMPSIA',
    'tengo 7 meses de embarazo y veo lucecitas': 'SIGNOS_PREECLAMPSIA',
    'estoy embarazada y tengo un dolor de cabeza muy fuerte': 'SIGNOS_PREECLAMPSIA',
    'tiene fiebre y le sangran las encías': 'ALARMA_DENGUE',
    'se desmayó y está convulsionando': 'PERDIDA_CONCIENCIA',
    'ya no quiero vivir': 'RIESGO_SUICIDA',
    'tiene fiebre y el cuello rígido': 'SIGNOS_MENINGEOS',
  };
  for (const [text, id] of Object.entries(cases)) {
    const ids = detectRedFlags(text).map((f) => f.id);
    assert.ok(ids.includes(id), `${text} → esperaba ${id}, obtuvo ${ids}`);
  }
});

test('banderas rojas: no se disparan con síntomas leves', () => {
  for (const text of ['tengo gripe y mocos', 'me duele la cabeza desde ayer', 'mi hijo tiene diarrea leve', 'dónde hay vacuna antigripal', 'estoy embarazada y se me hinchan los pies', 'estoy embarazada y me duele un poco la cabeza'])
    assert.deepEqual(detectRedFlags(text), [], text);
});

test('el esquema de salida exige el descargo y rechaza prescripciones', () => {
  const base = {
    intent: 'ORIENTACION_SINTOMAS',
    message: 'Acude al ambulatorio.',
    redFlag: false,
    redFlags: [],
    recommendedCenters: [],
    supplies: [],
    sources: [],
    needsLocation: false,
    alert: null,
    disclaimer: DISCLAIMER,
    mode: 'local',
  };
  assert.ok(DispatchOutputSchema.safeParse(base).success);
  assert.equal(DispatchOutputSchema.safeParse({ ...base, disclaimer: '' }).success, false);
  assert.equal(DispatchOutputSchema.safeParse({ ...base, message: 'Toma 1 g de acetaminofén' }).success, false);
});

test('se eliminan datos personales del texto ciudadano', () => {
  const out = stripPII('Me llamo Juan Pérez, cédula V-12.345.678, tlf 0414-1234567, correo juan@mail.com');
  assert.ok(!/12\.345\.678|0414|juan@mail|Pérez/.test(out), out);
});
