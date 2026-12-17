/**
 * Conector de avisos a comités de salud por parroquia (OE5 / Prompt 3.1).
 *
 *   evento (alerta, jornada, aviso) → comités de las parroquias afectadas →
 *   un registro por contacto en la bandeja → entrega por canal (o SIMULADO)
 *
 * Los mensajes solo llevan datos agregados: categoría, parroquia, conteos,
 * fechas y recomendaciones. Nunca textos de ciudadanos ni datos personales.
 */
import { Committee, maskTarget } from '../committees/committee.model.js';
import { Notification } from './notification.model.js';
import { Ambulatory } from '../ambulatories/ambulatory.model.js';
import { ChannelError, deliver } from '../../microservices/notifications/channels.js';
import { env } from '../../config/env.js';

const PARISH = {
  SANTA_ANA: 'Santa Ana',
  SAN_ANTONIO: 'San Antonio',
  SAN_GABRIEL: 'San Gabriel',
  GUZMAN_GUILLERMO: 'Guzmán Guillermo',
  LA_VELA_DE_CORO: 'La Vela de Coro',
};
const SYMPTOM_PLURAL = { FEBRIL: 'febriles', GASTROINTESTINAL: 'gastrointestinales', RESPIRATORIO: 'respiratorios', ERUPTIVO: 'eruptivos', OTRO: 'de otro tipo' };
const CAMPAIGN_LABEL = {
  VACUNACION: 'Jornada de vacunación',
  CONTROL_PRENATAL: 'Jornada de control prenatal',
  FUMIGACION: 'Jornada de fumigación',
  DESPARASITACION: 'Jornada de desparasitación',
  OTRA: 'Jornada de salud',
};

const parishNames = (list) => list.map((p) => PARISH[p] ?? p).join(', ');
const fmt = new Intl.DateTimeFormat('es-VE', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'America/Caracas' });
const fmtTime = new Intl.DateTimeFormat('es-VE', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Caracas' });

/* ───────── Redacción de mensajes ───────── */

export function alertMessage(alert, event) {
  const parish = PARISH[alert.parish] ?? alert.parish;
  const escalated = event === 'ALERTA_ESCALADA';
  const title = `${escalated ? '🔴 Alerta ALTA' : '🟠 Alerta preventiva'}: cuadros ${SYMPTOM_PLURAL[alert.symptomCategory]} en ${parish}`;
  const message = [
    `El radar epidemiológico de Coro Salud Pública IA detectó ${alert.reportCount} reportes comunitarios similares de cuadros ${SYMPTOM_PLURAL[alert.symptomCategory]} en un radio de ${alert.radiusMeters} m (parroquia ${parish}) durante las últimas 24 horas.`,
    alert.topConcepts?.length ? `Síntomas más reportados: ${alert.topConcepts.map((c) => c.replace(/_/g, ' ')).join(', ')}.` : '',
    `Recomendación: ${recommendation(alert.symptomCategory)}`,
    'Es una alerta automática y preventiva: requiere validación del equipo epidemiológico antes de comunicarse como brote confirmado.',
    `Más información: ${env.PUBLIC_BASE_URL}/radar`,
  ].filter(Boolean);
  return { title, message: message.join('\n\n') };
}

function recommendation(category) {
  return {
    FEBRIL: 'coordinar con el ambulatorio la búsqueda de casos y la eliminación de criaderos de zancudos en el sector.',
    GASTROINTESTINAL: 'verificar el agua de consumo del sector y reforzar la higiene de manos y alimentos.',
    RESPIRATORIO: 'vigilar a niños y adultos mayores con síntomas y revisar los esquemas de vacunación.',
    ERUPTIVO: 'solicitar evaluación del equipo epidemiológico y revisar los esquemas de vacunación.',
    OTRO: 'solicitar evaluación del equipo epidemiológico.',
  }[category];
}

export async function campaignMessage(campaign, event) {
  const center = campaign.ambulatoryId ? await Ambulatory.findById(campaign.ambulatoryId).lean() : null;
  const where = [center?.name, campaign.place].filter(Boolean).join(' — ') || 'Lugar por confirmar';
  const when = `${fmt.format(campaign.startsAt)} a ${fmtTime.format(campaign.endsAt)}`;
  const label = CAMPAIGN_LABEL[campaign.type];
  if (event === 'JORNADA_CANCELADA') {
    return {
      title: `❌ Suspendida: ${label.toLowerCase()} — ${campaign.title}`,
      message: `La jornada "${campaign.title}" prevista para el ${when} en ${where} fue suspendida. Les avisaremos la nueva fecha.\n\nParroquias: ${parishNames(campaign.parishes)}.`,
    };
  }
  const lines = [
    `${label}: ${campaign.title}`,
    `📅 ${when}`,
    `📍 ${where}`,
    `Parroquias: ${parishNames(campaign.parishes)}`,
    campaign.targetGroup ? `Dirigida a: ${campaign.targetGroup}` : '',
    campaign.description ?? '',
    'Lleven la tarjeta de vacunación o el carnet prenatal si lo tienen.',
    `Más información: ${env.PUBLIC_BASE_URL}`,
  ].filter(Boolean);
  return { title: `💉 ${label} en ${parishNames(campaign.parishes)}`, message: lines.join('\n') };
}

/* ───────── Reparto y entrega ───────── */

/** Comités activos suscritos a `kind` que cubren alguna de las parroquias. */
export function committeesFor(parishes, kind) {
  return Committee.find({ status: true, parishes: { $in: parishes }, subscriptions: kind }).lean();
}

async function sendOne(notification, contact) {
  notification.attempts += 1;
  try {
    notification.notificationState = await deliver(contact, notification);
    notification.sentAt = new Date();
    notification.lastError = undefined;
  } catch (err) {
    notification.notificationState = 'FALLIDO';
    notification.lastError = err instanceof ChannelError ? err.message : 'Error inesperado al enviar.';
  }
  await notification.save();
  return notification;
}

/**
 * Crea un registro por contacto de cada comité y los entrega en paralelo.
 * Es idempotente por (evento, origen, comité, contacto): no reenvía lo ya registrado.
 */
export async function fanOut({ kind, event, refId, parishes, title, message, createdBy, io }) {
  const committees = await committeesFor(parishes, kind);
  const jobs = [];
  for (const c of committees) {
    for (const [contactIndex, contact] of c.contacts.entries()) {
      const exists = refId ? await Notification.exists({ event, refId, committeeId: c._id, contactIndex }) : null;
      if (exists) continue;
      const n = new Notification({
        kind,
        event,
        refId,
        committeeId: c._id,
        committeeName: c.name,
        parishes: c.parishes.filter((p) => parishes.includes(p)),
        channel: contact.channel,
        contactIndex,
        targetMasked: maskTarget(contact.channel, contact.target),
        title,
        message,
        createdBy,
      });
      jobs.push(sendOne(n, contact));
    }
  }
  const results = await Promise.all(jobs);
  const summary = {
    committees: committees.length,
    notifications: results.length,
    sent: results.filter((n) => n.notificationState === 'ENVIADO').length,
    simulated: results.filter((n) => n.notificationState === 'SIMULADO').length,
    failed: results.filter((n) => n.notificationState === 'FALLIDO').length,
  };
  if (results.length) io?.emit('notifications:dispatched', { kind, event, refId: refId ? String(refId) : null, ...summary });
  return summary;
}

export async function notifyAlert(alert, { event = 'ALERTA_CREADA', io } = {}) {
  const { title, message } = alertMessage(alert, event);
  return fanOut({ kind: 'ALERTA', event, refId: alert._id, parishes: [alert.parish], title, message, io });
}

export async function notifyCampaign(campaign, { event = 'JORNADA_PROGRAMADA', createdBy, io } = {}) {
  const { title, message } = await campaignMessage(campaign, event);
  const summary = await fanOut({ kind: 'JORNADA', event, refId: campaign._id, parishes: campaign.parishes, title, message, createdBy, io });
  if (event === 'JORNADA_PROGRAMADA') {
    campaign.notifiedAt = new Date();
    await campaign.save();
  }
  return summary;
}

/** Aviso libre a parroquias (el llamador ya validó la ética del texto). */
export function broadcast({ parishes, title, message, createdBy, io }) {
  return fanOut({ kind: 'AVISO', event: 'AVISO_MANUAL', parishes, title: `📢 ${title}`, message: `${message}\n\nParroquias: ${parishNames(parishes)}.`, createdBy, io });
}

/** Reintenta un aviso FALLIDO con el contacto actual del comité. */
export async function retryNotification(notification) {
  const committee = await Committee.findById(notification.committeeId).lean();
  const contact = committee?.contacts[notification.contactIndex];
  if (!committee || !contact) {
    notification.notificationState = 'FALLIDO';
    notification.lastError = 'El comité o su contacto ya no existen.';
    await notification.save();
    return notification;
  }
  return sendOne(notification, contact);
}
