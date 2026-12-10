import { env } from '../config/env.js';
import { EmailMessage } from '../models/index.js';

const RESEND_ENDPOINT = 'https://api.resend.com/emails';
const BREVO_ENDPOINT = 'https://api.brevo.com/v3/smtp/email';
const REQUEST_TIMEOUT_MS = 10000;

function transportName() {
  return String(env.emailTransport || 'console').trim().toLowerCase();
}

function parseSender(value) {
  const raw = String(value || '').trim();
  const match = /^(.*?)\s*<([^>]+)>$/.exec(raw);
  if (match) {
    return { name: match[1].replace(/^"|"$/g, '').trim() || 'HobbyShare', email: match[2].trim() };
  }
  return { name: 'HobbyShare', email: raw };
}

async function postJson(url, headers, body) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(payload?.message || `Email provider returned ${response.status}.`);
    }
    return payload;
  } finally {
    clearTimeout(timeout);
  }
}

async function deliverWithResend({ to, subject, text, html }) {
  if (!env.resendApiKey) {
    throw new Error('RESEND_API_KEY is not configured.');
  }

  const payload = await postJson(
    RESEND_ENDPOINT,
    { Authorization: `Bearer ${env.resendApiKey}` },
    {
      from: env.emailFrom,
      to: [to],
      subject,
      text,
      html,
    }
  );

  return { providerId: payload?.id || '' };
}

async function deliverWithBrevo({ to, subject, text, html }) {
  if (!env.brevoApiKey) {
    throw new Error('BREVO_API_KEY is not configured.');
  }

  const sender = parseSender(env.emailFrom);
  const payload = await postJson(
    BREVO_ENDPOINT,
    { 'api-key': env.brevoApiKey, accept: 'application/json' },
    {
      sender,
      to: [{ email: to }],
      subject,
      htmlContent: html || undefined,
      textContent: text || undefined,
    }
  );

  return { providerId: payload?.messageId || '' };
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

    if (transport === 'brevo') {
      const { providerId } = await deliverWithBrevo({ to, subject, text, html });
      if (record) {
        record.providerId = providerId;
        await record.save().catch(() => {});
      }
      return record;
    }

    throw new Error(`Unknown EMAIL_TRANSPORT "${transport}". Use console, resend, brevo or off.`);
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
