/**
 * Proveedor opcional: Claude (Anthropic) para clasificar intención y redactar
 * la orientación a partir de los fragmentos RAG. Se activa con AI_PROVIDER=anthropic.
 *
 * Credenciales: AI_API_KEY (o ANTHROPIC_API_KEY / un perfil de `ant auth login`), solo en el backend.
 * Política de la cátedra: timeout (AI_TIMEOUT_MS), máximo 2 reintentos (AI_MAX_RETRIES) y
 * registro de cada llamada con lo enviado y su costo. Por privacidad, del texto del ciudadano
 * solo se registra el tamaño, nunca el contenido.
 * Todo lo que devuelve pasa luego por la aduana Zod de salida (reglas éticas);
 * ante error, rechazo o salida inválida se usa el proveedor local.
 */
import Anthropic from '@anthropic-ai/sdk';
import { env } from '../../../config/env.js';

let client = null;
const getClient = () => {
  // Timeout y reintentos limitados (política de la cátedra: máximo 2).
  client ??= new Anthropic({ ...(env.AI_API_KEY && { apiKey: env.AI_API_KEY }), timeout: env.AI_TIMEOUT_MS, maxRetries: env.AI_MAX_RETRIES });
  return client;
};

/** Precio en US$ por millón de tokens (entrada / salida). */
export const PRICING = Object.freeze({
  'claude-opus-5-5': { input: 4, output: 20 },
  'claude-opus-5': { input: 5, output: 25 },
  'claude-opus-4-8': { input: 5, output: 25 },
  'claude-sonnet-5-5': { input: 2, output: 10 },
  'claude-haiku-5-5': { input: 0.1, output: 0.5 },
});

/** Costo estimado de una respuesta según el modelo que efectivamente respondió. */
export function estimateCost(model, usage = {}) {
  const price = PRICING[model] ?? PRICING[env.AI_MODEL] ?? PRICING['claude-opus-5-5'];
  const input = (usage.input_tokens ?? 0) + (usage.cache_creation_input_tokens ?? 0) + (usage.cache_read_input_tokens ?? 0);
  const output = usage.output_tokens ?? 0;
  return { inputTokens: input, outputTokens: output, costUsd: (input * price.input + output * price.output) / 1e6 };
}

/**
 * Llamada base: texto de respuesta o null si fue rechazada.
 * `meter` (opcional) acumula tokens y costo de toda la consulta para la bitácora.
 */
async function complete({ system, user, maxTokens = 4000, task, sent = {}, meter }) {
  const started = Date.now();
  const response = await getClient().beta.messages.create({
    model: env.AI_MODEL,
    max_tokens: maxTokens,
    // Respaldo del servidor si el modelo rechaza la solicitud por política de seguridad.
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    // Tareas cortas: esfuerzo bajo para responder rápido.
    output_config: { effort: 'low' },
    system,
    messages: [{ role: 'user', content: user }],
  });
  const cost = estimateCost(response.model, response.usage);
  if (meter) {
    meter.inputTokens = (meter.inputTokens ?? 0) + cost.inputTokens;
    meter.outputTokens = (meter.outputTokens ?? 0) + cost.outputTokens;
    meter.costUsd = (meter.costUsd ?? 0) + cost.costUsd;
  }
  console.log(
    `[ia] ${task} · modelo ${response.model} · enviado: ${JSON.stringify(sent)} · tokens ${cost.inputTokens}/${cost.outputTokens}` +
      ` · costo US$ ${cost.costUsd.toFixed(5)} · ${Date.now() - started} ms · fin ${response.stop_reason}`,
  );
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
export async function classifyIntent(message, { meter } = {}) {
  const text = await complete({
    system: ROUTER_SYSTEM,
    user: message,
    maxTokens: 2000,
    task: 'enrutador',
    sent: { promptChars: ROUTER_SYSTEM.length, messageChars: message.length },
    meter,
  });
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
export async function composeOrientation({ message, chunks, centersText, meter }) {
  const context = chunks.map((c, i) => `[${i + 1}] (${c.title}) ${c.text}`).join('\n\n');
  const user = `Mensaje del ciudadano:\n"""${message}"""\n\nFragmentos de protocolo:\n${context}\n\n${centersText ? `Centros abiertos cercanos:\n${centersText}\n\n` : ''}Redacta la orientación.`;
  return complete({
    system: ORIENTATION_SYSTEM,
    user,
    maxTokens: 4000,
    task: 'orientación',
    sent: { promptChars: ORIENTATION_SYSTEM.length, messageChars: message.length, chunks: chunks.map((c) => c.chunkId), centers: Boolean(centersText) },
    meter,
  });
}
