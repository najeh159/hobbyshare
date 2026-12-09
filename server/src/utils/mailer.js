import { env } from '../config/env.js';
import { EmailMessage } from '../models/index.js';

const RESEND_ENDPOINT = 'https://api.resend.com/emails';
const REQUEST_TIMEOUT_MS = 10000;

function transportName() {
  return String(env.emailTransport || 'console').trim().toLowerCase();
}

async function deliverWithResend({ to, subject, text, html }) {
  if (!env.resendApiKey) {
    throw new Error('RESEND_API_KEY is not configured.');
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(RESEND_ENDPOINT, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: env.emailFrom,
        to: [to],
        subject,
        text,
        html,
      }),
      signal: controller.signal,
    });

    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(payload?.message || `Email provider returned ${response.status}.`);
    }
    return { providerId: payload?.id || '' };
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Sends a transactional email and records the attempt in the database.
 *
 * Delivery is best-effort: callers are user actions (bookings, messages,
 * moderation) and must never fail because an email provider is unavailable.
 * The default `console` transport logs locally and keeps the full message in
 * the admin outbox, which makes the feature demonstrable without an API key.
 */
export async function sendEmail({ to, subject, text = '', html = '', userId = null, type = 'notification' }) {
  if (!to || !subject) return null;

  const transport = transportName();
  const record = await EmailMessage.create({
    userId: userId || null,
    to,
    subject,
    text,
    html,
    type,
    status: transport === 'off' ? 'skipped' : 'sent',
    provider: transport,
  }).catch((error) => {
    console.error('[email] Could not record message:', error.message);
    return null;
  });

  try {
    if (transport === 'off') {
      return record;
    }

    if (transport === 'console') {
      console.log(`[email] console → ${to} · ${subject}`);
      return record;
    }

    if (transport === 'resend') {
      const { providerId } = await deliverWithResend({ to, subject, text, html });
      if (record) {
        record.providerId = providerId;
        await record.save().catch(() => {});
      }
      return record;
    }

    throw new Error(`Unknown EMAIL_TRANSPORT "${transport}". Use console, resend or off.`);
  } catch (error) {
    const message = error.name === 'AbortError' ? 'Email provider timed out.' : error.message;
    console.error(`[email] Delivery failed → ${to}: ${message}`);
    if (record) {
      record.status = 'failed';
      record.error = message.slice(0, 500);
      await record.save().catch(() => {});
    }
    return record;
  }
}
