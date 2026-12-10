import { env } from '../config/env.js';
import { EmailMessage } from '../models/index.js';

const RESEND_ENDPOINT = 'https://api.resend.com/emails';
const BREVO_ENDPOINT = 'https://api.brevo.com/v3/smtp/email';
const MAILJET_ENDPOINT = 'https://api.mailjet.com/v3.1/send';
const REQUEST_TIMEOUT_MS = 10000;

function transportName() {
  return String(env.emailTransport || 'console').trim().toLowerCase();
}

export function parseSender(value) {
  const raw = String(value || '').trim();
  if (!raw) return { name: 'HobbyShare', email: '' };

  // "Name <address@example.com>" (quotes around the name are allowed).
  const bracket = /^(.*?)<\s*([^<>]+)\s*>\s*$/.exec(raw);
  if (bracket) {
    const name = bracket[1].trim().replace(/^["']+|["']+$/g, '').trim();
    return { name: name || 'HobbyShare', email: bracket[2].trim() };
  }

  // Tolerate "Name address@example.com" and stray quotes, which providers reject.
  const address = /([^\s<>"',;]+@[^\s<>"',;]+\.[^\s<>"',;]+)/.exec(raw);
  if (address) {
    const email = address[1].trim();
    const name = raw.replace(address[1], '').replace(/["'<>]/g, ' ').replace(/\s+/g, ' ').trim();
    return { name: name || 'HobbyShare', email };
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
    const text = await response.text().catch(() => '');
    let data = {};
    try {
      data = text ? JSON.parse(text) : {};
    } catch {
      data = { message: text.slice(0, 300) };
    }
    if (!response.ok) {
      throw new Error(providerErrorMessage(data, response.status));
    }
    return { data, headers: Object.fromEntries(response.headers.entries()) };
  } finally {
    clearTimeout(timeout);
  }
}

/** Providers all nest their error text differently; dig out the useful line. */
function providerErrorMessage(data, status) {
  return (
    data?.message ||
    data?.Message ||
    data?.ErrorMessage ||
    data?.Error?.Message ||
    data?.errors?.[0]?.message ||
    data?.Messages?.[0]?.Errors?.[0]?.ErrorMessage ||
    `Email provider returned ${status}.`
  );
}

async function deliverWithResend({ to, subject, text, html }) {
  if (!env.resendApiKey) {
    throw new Error('RESEND_API_KEY is not configured.');
  }

  const { data } = await postJson(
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

  return { providerId: data?.id || '' };
}

async function deliverWithBrevo({ to, subject, text, html }) {
  if (!env.brevoApiKey) {
    throw new Error('BREVO_API_KEY is not configured.');
  }

  const sender = parseSender(env.emailFrom);
  const { data } = await postJson(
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

  return { providerId: data?.messageId || '' };
}

async function deliverWithMailjet({ to, subject, text, html }) {
  if (!env.mailjetApiKey || !env.mailjetApiSecret) {
    throw new Error('MAILJET_API_KEY and MAILJET_API_SECRET are not configured.');
  }

  const sender = parseSender(env.emailFrom);
  const basic = Buffer.from(`${env.mailjetApiKey}:${env.mailjetApiSecret}`).toString('base64');
  const { data } = await postJson(
    MAILJET_ENDPOINT,
    { Authorization: `Basic ${basic}` },
    {
      Messages: [
        {
          From: { Email: sender.email, Name: sender.name },
          To: [{ Email: to }],
          Subject: subject,
          TextPart: text || undefined,
          HTMLPart: html || undefined,
        },
      ],
      SandboxMode: false,
    }
  );

  const result = data?.Messages?.[0];
  if (result?.Status && result.Status !== 'success') {
    const reason = result.Errors?.map((item) => item.ErrorMessage).filter(Boolean).join('; ');
    throw new Error(reason || 'Mailjet rejected the message.');
  }

  return { providerId: result?.To?.[0]?.MessageID || '' };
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

    if (transport === 'mailjet') {
      const { providerId } = await deliverWithMailjet({ to, subject, text, html });
      if (record) {
        record.providerId = providerId;
        await record.save().catch(() => {});
      }
      return record;
    }

    throw new Error(`Unknown EMAIL_TRANSPORT "${transport}". Use console, resend, brevo, mailjet or off.`);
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
