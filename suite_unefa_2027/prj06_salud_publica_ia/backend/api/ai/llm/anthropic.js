/**
 * Proveedor opcional: Claude (Anthropic) para clasificar intención y redactar
 * la orientación a partir de los fragmentos RAG. Se activa con LLM_PROVIDER=anthropic.
 *
 * Credenciales: el SDK las resuelve solo (ANTHROPIC_API_KEY o un perfil de `ant auth login`).
 * Todo lo que devuelve pasa luego por la aduana Zod de salida (reglas éticas);
 * ante error, rechazo o salida inválida se usa el proveedor local.
 */
import Anthropic from '@anthropic-ai/sdk';
import { env } from '../../../config/env.js';

let client = null;
const getClient = () => {
  client ??= new Anthropic({ timeout: env.LLM_TIMEOUT_MS, maxRetries: 1 });
  return client;
};

/** Llamada base: texto de respuesta o null si fue rechazada. */
async function complete({ system, user, maxTokens = 4000 }) {
  const response = await getClient().beta.messages.create({
    model: env.ANTHROPIC_MODEL,
    max_tokens: maxTokens,
    // Respaldo del servidor si el modelo rechaza la solicitud por política de seguridad.
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    // Tareas cortas: esfuerzo bajo para responder rápido.
    output_config: { effort: 'low' },
    system,
    messages: [{ role: 'user', content: user }],
  });
  if (response.stop_reason === 'refusal') return null;
  return response.content
    .filter((b) => b.type === 'text')
    .map((b) => b.text)
    .join('')
    .trim();
}

const ROUTER_SYSTEM = `Eres el enrutador del orientador sanitario "Coro Salud Pública IA" (Coro, estado Falcón, Venezuela).
Clasifica el mensaje del ciudadano y responde SOLO con un objeto JSON, sin texto adicional, con esta forma:
{"intent": "...", "specialty": ..., "supplyQuery": ..., "protocolCategories": [...]}
- intent: ORIENTACION_SINTOMAS (describe síntomas propios o de un familiar), BUSCAR_CENTRO (busca dónde atenderse u horarios/guardias),
  BUSCAR_INSUMO (busca vacunas, sueros, nebulizaciones o medicamentos disponibles), REPORTAR_SINTOMAS (avisa de varios casos en su comunidad),
  FUERA_DE_ALCANCE (cualquier otra cosa).
- specialty: una de MEDICINA_GENERAL, PEDIATRIA, GINECO_OBSTETRICIA, TRAUMATOLOGIA, EMERGENCIA, NEBULIZACION, VACUNACION, CONTROL_PRENATAL, ODONTOLOGIA, LABORATORIO, o null.
- supplyQuery: nombre corto del insumo buscado (solo si intent es BUSCAR_INSUMO), si no null.
- protocolCategories: hasta 4 de TRIAJE, PEDIATRIA, ENFERMEDADES_VECTORIALES, GASTROINTESTINAL, RESPIRATORIO, MATERNO_INFANTIL, VACUNACION, ACCIDENTES_OFIDICOS, CRONICOS.`;

/** Devuelve un objeto sin validar (el llamador lo valida con Zod) o null. */
export async function classifyIntent(message) {
  const text = await complete({ system: ROUTER_SYSTEM, user: message, maxTokens: 2000 });
  if (!text) return null;
  const json = text.match(/\{[\s\S]*\}/);
  return json ? JSON.parse(json[0]) : null;
}

const ORIENTATION_SYSTEM = `Eres el Orientador Sanitario de "Coro Salud Pública IA", un servicio público de orientación preventiva para Coro y La Vela (Falcón, Venezuela).
Reglas que NO puedes romper:
1. Nunca diagnostiques ("usted tiene...") ni nombres enfermedades como conclusión.
2. Nunca recomiendes, nombres ni dosifiques medicamentos; nunca indiques frecuencias ni cómo tomarlos.
3. Usa SOLO la información de los fragmentos de protocolo entregados. Si no alcanza, dilo y sugiere acudir al ambulatorio.
4. Indica qué tipo de centro conviene (ambulatorio, CDI u hospital) y cuándo acudir.
Estilo: español claro y cálido, tuteo, máximo 120 palabras, sin listas largas ni encabezados. No agregues descargos legales: el sistema los añade.`;

/** Redacta la orientación con base en fragmentos RAG. Devuelve texto o null. */
export async function composeOrientation({ message, chunks, centersText }) {
  const context = chunks.map((c, i) => `[${i + 1}] (${c.title}) ${c.text}`).join('\n\n');
  const user = `Mensaje del ciudadano:\n"""${message}"""\n\nFragmentos de protocolo:\n${context}\n\n${centersText ? `Centros abiertos cercanos:\n${centersText}\n\n` : ''}Redacta la orientación.`;
  return complete({ system: ORIENTATION_SYSTEM, user, maxTokens: 4000 });
}
