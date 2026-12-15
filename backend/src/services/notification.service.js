import { prisma } from '../config/prisma.js';
import { getSettings, formatMoney } from './settings.service.js';
import { deliverToSalon, whatsappConfig } from './whatsapp.service.js';
import { minutesTo12h, formatNiceDate, fromDbDate } from '../utils/time.js';

/**
 * Notification service — transactional outbox around WhatsApp.
 *
 * 1. `enqueueAppointmentNotification` renders the message and stores a NotificationLog row
 *    with a UNIQUE dedupeKey (type + appointment id + a content hash). Duplicate calls
 *    (double-clicked submit, retried HTTP request, repeated status change) are no-ops.
 * 2. `dispatchNotification` attempts delivery and records SENT / FAILED with the provider error.
 *    Failures never throw to the caller: bookings must succeed even if WhatsApp is down.
 * 3. `dispatchPending` (called on a timer + from the admin UI) retries FAILED/PENDING logs
 *    with exponential cooldown based on `attempts`.
 */

const MAX_ATTEMPTS = 8;

const hash = (s) => {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (Math.imul(31, h) + s.charCodeAt(i)) | 0;
  return Math.abs(h).toString(36);
};

/** Build the WhatsApp message body for a given notification type + appointment record */
export function renderAppointmentMessage(type, appointment, settings) {
  const c = appointment.customer;
  const services = appointment.services.map((s) => s.name).join(', ');
  const money = (n) => formatMoney(n, settings);
  const dateStr = formatNiceDate(appointment.date);
  const timeStr = `${minutesTo12h(appointment.startMinute)}`;
  const endStr = `${minutesTo12h(appointment.endMinute)}`;
  const durationStr = `${appointment.totalDurationMinutes} min`;
  const ref = `#${appointment.reference}`;
  const notes = appointment.customerNotes ? appointment.customerNotes : '—';
  const staffName = appointment.staff?.name || '—';

  switch (type) {
    case 'NEW_BOOKING':
      return [
        'NEW SALON APPOINTMENT',
        '',
        `Booking ID: ${ref}`,
        '',
        `Customer: ${c.name}`,
        `Phone: ${c.phone}`,
        `Email: ${c.email || '—'}`,
        '',
        `Service: ${services}`,
        `Stylist: ${staffName}`,
        `Date: ${dateStr}`,
        `Time: ${timeStr} – ${endStr}`,
        `Duration: ${durationStr}`,
        `Total: ${money(appointment.totalPrice)}`,
        '',
        `Notes: ${notes}`,
        '',
        `Status: ${appointment.status === 'PENDING' ? 'Pending Confirmation' : appointment.status}`,
      ].join('\n');
    case 'BOOKING_CANCELLED':
      return [
        'SALON APPOINTMENT CANCELLED',
        '',
        `Booking ID: ${ref}`,
        `Customer: ${c.name} (${c.phone})`,
        `Service: ${services}`,
        `Stylist: ${staffName}`,
        `Date: ${dateStr}`,
        `Time: ${timeStr} – ${endStr}`,
        '',
        'This appointment has been cancelled.',
      ].join('\n');
    case 'BOOKING_RESCHEDULED':
      return [
        'SALON APPOINTMENT RESCHEDULED',
        '',
        `Booking ID: ${ref}`,
        `Customer: ${c.name} (${c.phone})`,
        `Service: ${services}`,
        `Stylist: ${staffName}`,
        `NEW Date: ${dateStr}`,
        `NEW Time: ${timeStr} – ${endStr}`,
        `Duration: ${durationStr}`,
        `Total: ${money(appointment.totalPrice)}`,
        '',
        'The appointment has been moved to the new slot above.',
      ].join('\n');
    case 'BOOKING_CONFIRMED':
      return [
        'SALON APPOINTMENT CONFIRMED',
        '',
        `Booking ID: ${ref}`,
        `Customer: ${c.name} (${c.phone})`,
        `Service: ${services}`,
        `Stylist: ${staffName}`,
        `Date: ${dateStr}`,
        `Time: ${timeStr} – ${endStr}`,
        `Total: ${money(appointment.totalPrice)}`,
        '',
        'Status: Confirmed ✓',
      ].join('\n');
    case 'BOOKING_REJECTED':
      return [
        'SALON APPOINTMENT REJECTED',
        '',
        `Booking ID: ${ref}`,
        `Customer: ${c.name} (${c.phone})`,
        `Service: ${services}`,
        `Requested: ${dateStr}, ${timeStr}`,
        '',
        'This booking request was rejected by the salon.',
      ].join('\n');
    case 'BOOKING_COMPLETED':
      return [
        'SALON APPOINTMENT COMPLETED',
        '',
        `Booking ID: ${ref}`,
        `Customer: ${c.name} (${c.phone})`,
        `Service: ${services}`,
        `Stylist: ${staffName}`,
        `Date: ${dateStr}, ${timeStr}`,
        `Total: ${money(appointment.totalPrice)}`,
        '',
        'Status: Completed ✓',
      ].join('\n');
    case 'BOOKING_NO_SHOW':
      return [
        'SALON APPOINTMENT — NO SHOW',
        '',
        `Booking ID: ${ref}`,
        `Customer: ${c.name} (${c.phone})`,
        `Service: ${services}`,
        `Date: ${dateStr}, ${timeStr}`,
        '',
        'Customer did not arrive for this appointment.',
      ].join('\n');
    default:
      return `Salon appointment update — ${ref}`;
  }
}

/** Short template body parameters (used when a Meta-approved template is configured) */
function templateParamsFor(type, appointment, settings) {
  const c = appointment.customer;
  const services = appointment.services.map((s) => s.name).join(', ');
  return [
    appointment.reference,
    c.name,
    c.phone,
    services,
    appointment.staff?.name || '—',
    `${formatNiceDate(appointment.date)}, ${minutesTo12h(appointment.startMinute)}`,
    formatMoney(appointment.totalPrice, settings),
  ];
}

/**
 * Render + persist a notification (idempotent). Returns the created (or existing) log row.
 * Never throws for dedupe; does not send yet.
 */
export async function enqueueAppointmentNotification(type, appointment, extraKey = '') {
  const settings = await getSettings();
  const body = renderAppointmentMessage(type, appointment, settings);
  const dedupeKey = `${type}:${appointment.id}:${hash(body + extraKey)}`;

  const existing = await prisma.notificationLog.findUnique({ where: { dedupeKey } });
  if (existing) return existing;

  const recipient = String(settings.whatsappNumber || '').replace(/\D/g, '');
  try {
    return await prisma.notificationLog.create({
      data: {
        dedupeKey,
        type,
        appointmentId: appointment.id,
        recipient,
        payload: {
          appointmentId: appointment.id,
          reference: appointment.reference,
          templateParams: templateParamsFor(type, appointment, settings),
        },
        renderedText: body,
        status: 'PENDING',
      },
    });
  } catch (e) {
    // Unique constraint race — another request created it first
    if (e.code === 'P2002') return prisma.notificationLog.findUnique({ where: { dedupeKey } });
    throw e;
  }
}

/** Attempt delivery of one log row. Never throws. */
export async function dispatchNotification(logId) {
  const log = await prisma.notificationLog.findUnique({ where: { id: logId } });
  if (!log || log.status === 'SENT' || log.status === 'SKIPPED') return log;

  const cfg = whatsappConfig();
  if (!log.recipient) {
    return prisma.notificationLog.update({
      where: { id: log.id },
      data: { status: 'SKIPPED', lastError: 'Salon WhatsApp number is not configured' },
    });
  }

  try {
    const result = await deliverToSalon({
      to: log.recipient,
      type: log.type,
      body: log.renderedText,
      templateParams: log.payload?.templateParams || [],
    });
    return prisma.notificationLog.update({
      where: { id: log.id },
      data: {
        status: result.simulated ? 'SKIPPED' : 'SENT',
        attempts: { increment: 1 },
        sentAt: new Date(),
        providerMessageId: result.messageId || null,
        lastError: result.simulated ? 'Simulation mode — add WHATSAPP_ACCESS_TOKEN and WHATSAPP_PHONE_NUMBER_ID to send live' : null,
        payload: { ...log.payload, lastRequest: result.payload, channel: result.channel },
      },
    });
  } catch (err) {
    const attempts = log.attempts + 1;
    return prisma.notificationLog.update({
      where: { id: log.id },
      data: {
        status: attempts >= MAX_ATTEMPTS ? 'FAILED' : 'PENDING',
        attempts,
        lastError: String(err.message || err).slice(0, 500),
      },
    });
  }
}

/** Enqueue + dispatch in one call; safe to await from controllers (never throws). */
export async function notifyAppointment(type, appointment, extraKey = '') {
  try {
    const log = await enqueueAppointmentNotification(type, appointment, extraKey);
    if (log.status === 'PENDING') return await dispatchNotification(log.id);
    return log;
  } catch (err) {
    console.error('[notifications] enqueue failed:', err.message);
    return null;
  }
}

/** Retry dispatcher — used by the periodic job and by the admin "Retry" button. */
export async function dispatchPending({ maxAgeMinutes = 0 } = {}) {
  const now = Date.now();
  const due = await prisma.notificationLog.findMany({
    where: { status: 'PENDING', attempts: { lt: MAX_ATTEMPTS } },
    orderBy: { createdAt: 'asc' },
    take: 25,
  });
  const results = [];
  for (const log of due) {
    // Exponential backoff between attempts: 30s, 2m, 8m, 30m...
    const cooldownMs = log.attempts === 0 ? 0 : 30_000 * Math.pow(4, log.attempts - 1);
    if (maxAgeMinutes > 0) {
      const age = now - new Date(log.createdAt).getTime();
      if (age < maxAgeMinutes * 60_000) continue;
    }
    if (log.attempts > 0 && now - new Date(log.updatedAt || log.createdAt).getTime() < cooldownMs) continue;
    results.push(await dispatchNotification(log.id));
  }
  return results;
}

export { MAX_ATTEMPTS, fromDbDate };
