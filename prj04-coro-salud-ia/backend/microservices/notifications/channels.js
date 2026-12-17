/**
 * Adaptadores de canales externos del conector de avisos
 * (skills/MCP_External_Connectors.md: correo, Telegram y webhooks).
 *
 * Reglas:
 *  - Credenciales solo por variables de entorno (TELEGRAM_BOT_TOKEN, SMTP_URL, WEBHOOK_SECRET).
 *  - Con NOTIFY_DELIVERY=simulado (por defecto) nada sale del servidor: el aviso queda
 *    en la bandeja como SIMULADO. Así el sistema funciona sin conectores configurados.
 *  - Un canal sin credenciales devuelve un error legible y el aviso queda FALLIDO (reintentable).
 */
import crypto from 'node:crypto';
import { env } from '../../config/env.js';

export class ChannelError extends Error {}

const withTimeout = () => AbortSignal.timeout(env.NOTIFY_TIMEOUT_MS);

async function sendTelegram(chatId, { title, message }) {
  if (!env.TELEGRAM_BOT_TOKEN) throw new ChannelError('Telegram no está configurado (falta TELEGRAM_BOT_TOKEN).');
  const res = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: chatId, text: `${title}\n\n${message}`, disable_web_page_preview: true }),
    signal: withTimeout(),
  });
  if (!res.ok) throw new ChannelError(`Telegram respondió ${res.status}.`);
}

let transporter = null;
async function sendEmail(to, { title, message }) {
  if (!env.SMTP_URL) throw new ChannelError('El correo no está configurado (falta SMTP_URL).');
  if (!transporter) {
    const nodemailer = await import('nodemailer');
    transporter = nodemailer.createTransport(env.SMTP_URL);
  }
  await transporter.sendMail({ from: env.SMTP_FROM, to, subject: title, text: message });
}

async function sendWebhook(url, payload) {
  const body = JSON.stringify(payload);
  const headers = { 'Content-Type': 'application/json', 'User-Agent': 'coro-salud-ia-notifier/1.0' };
  // Firma HMAC para que el receptor verifique que el aviso viene de Coro Salud.
  if (env.WEBHOOK_SECRET) headers['X-Coro-Signature'] = `sha256=${crypto.createHmac('sha256', env.WEBHOOK_SECRET).update(body).digest('hex')}`;
  const res = await fetch(url, { method: 'POST', headers, body, signal: withTimeout() });
  if (!res.ok) throw new ChannelError(`El webhook respondió ${res.status}.`);
}

/**
 * Entrega un aviso por el canal del contacto.
 * @returns {'ENVIADO'|'SIMULADO'}
 */
export async function deliver(contact, notification) {
  if (contact.channel === 'REGISTRO' || env.NOTIFY_DELIVERY === 'simulado') return 'SIMULADO';
  const { title, message } = notification;
  try {
    switch (contact.channel) {
      case 'TELEGRAM':
        await sendTelegram(contact.target, { title, message });
        break;
      case 'EMAIL':
        await sendEmail(contact.target, { title, message });
        break;
      case 'WEBHOOK':
        await sendWebhook(contact.target, {
          kind: notification.kind,
          event: notification.event,
          refId: notification.refId ? String(notification.refId) : null,
          parishes: notification.parishes,
          title,
          message,
          sentAt: new Date().toISOString(),
        });
        break;
      default:
        throw new ChannelError(`Canal desconocido: ${contact.channel}`);
    }
  } catch (err) {
    if (err instanceof ChannelError) throw err;
    // Errores de red/tiempo de espera: mensaje legible sin detalles internos.
    throw new ChannelError(err?.name === 'TimeoutError' ? 'El canal no respondió a tiempo.' : 'No se pudo contactar el canal.');
  }
  return 'ENVIADO';
}
