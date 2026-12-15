import { env } from '../config/env.js';

/**
 * WhatsApp Business Cloud API client (Meta Graph API).
 *
 * Credentials live ONLY in backend environment variables:
 *   WHATSAPP_ACCESS_TOKEN   – permanent System User token from Meta Business Suite
 *   WHATSAPP_PHONE_NUMBER_ID – the sender phone number ID (not the phone number itself)
 *
 * When credentials are absent (or WHATSAPP_MODE=simulate) every "send" resolves to
 * { simulated: true } and the full payload is written to the NotificationLog so the
 * exact message that *would* be delivered is visible in Admin → Notifications.
 */

export function whatsappConfig() {
  const { mode, phoneNumberId, accessToken, graphVersion, templates } = env.whatsapp;
  const configured = Boolean(phoneNumberId && accessToken);
  const live = mode === 'live' || (mode === 'auto' && configured);
  return { live: live && configured, configured, phoneNumberId, accessToken, graphVersion, templates };
}

const graphUrl = (cfg) => `https://graph.facebook.com/${cfg.graphVersion}/${cfg.phoneNumberId}/messages`;

/** Normalise a phone number to digits only (Meta requires international format without '+') */
export function normalisePhone(raw, defaultCountryCode = '') {
  let digits = String(raw || '').replace(/[^\d+]/g, '').replace(/^\+/, '');
  digits = digits.replace(/\D/g, '');
  if (defaultCountryCode && digits.length === 10) digits = `${defaultCountryCode}${digits}`;
  return digits;
}

/**
 * Send a free-form text message. Only valid inside an open 24-hour customer
 * service window — good for notifying the salon owner's own number (they may
 * have messaged the bot) or testing.
 */
export async function sendText({ to, body }) {
  const cfg = whatsappConfig();
  const payload = {
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to,
    type: 'text',
    text: { preview_url: false, body },
  };
  if (!cfg.live) {
    return { simulated: true, payload };
  }
  const res = await fetch(graphUrl(cfg), {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${cfg.accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = data?.error?.message || `WhatsApp API error (${res.status})`;
    const err = new Error(msg);
    err.status = res.status;
    err.payload = payload;
    throw err;
  }
  return { simulated: false, payload, messageId: data?.messages?.[0]?.id || null, response: data };
}

/**
 * Send a pre-approved template message (required for business-initiated messages
 * to customers who haven't messaged first). `bodyParams` fills {{1}}, {{2}}...
 */
export async function sendTemplate({ to, templateName, languageCode = 'en', bodyParams = [] }) {
  const cfg = whatsappConfig();
  const payload = {
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to,
    type: 'template',
    template: {
      name: templateName,
      language: { code: languageCode },
      components: bodyParams.length
        ? [{ type: 'body', parameters: bodyParams.map((text) => ({ type: 'text', text: String(text) })) }]
        : undefined,
    },
  };
  if (!cfg.live) {
    return { simulated: true, payload };
  }
  const res = await fetch(graphUrl(cfg), {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${cfg.accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = data?.error?.message || `WhatsApp API error (${res.status})`;
    const err = new Error(msg);
    err.status = res.status;
    err.payload = payload;
    throw err;
  }
  return { simulated: false, payload, messageId: data?.messages?.[0]?.id || null, response: data };
}

/**
 * Deliver a notification to the salon's WhatsApp number.
 * Strategy:
 *   1. If a template for this notification type is configured → send the template (works 24/7,
 *      business-initiated).
 *   2. Otherwise → send a plain text message (works when the recipient has an open session;
 *      Meta will reject otherwise, which we surface as a FAILED log with the exact error).
 * The rendered message body is stored on the log entry regardless of the strategy.
 */
export async function deliverToSalon({ to, type, body, templateParams = [] }) {
  const cfg = whatsappConfig();
  const templateName = cfg.templates[type] || '';
  const recipient = normalisePhone(to, env.whatsapp.defaultCountryCode);
  if (!recipient) throw new Error('No salon WhatsApp number configured');

  if (templateName) {
    const result = await sendTemplate({ to: recipient, templateName, bodyParams: templateParams });
    return { ...result, recipient, channel: 'template', templateName };
  }
  const result = await sendText({ to: recipient, body });
  return { ...result, recipient, channel: 'text' };
}
