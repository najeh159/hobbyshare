import { env } from '../config/env.js';

export function absoluteAppUrl(path = '') {
  if (!path) return env.appUrl;
  if (/^https?:\/\//i.test(path)) return path;
  return `${env.appUrl}${path.startsWith('/') ? path : `/${path}`}`;
}

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

/**
 * Renders the transactional email for an in-app notification.
 * Kept deliberately plain: no marketing copy, one clear action.
 */
export function renderNotificationEmail({ recipientName = '', title, body = '', link = '' }) {
  const firstName = recipientName.trim().split(/\s+/)[0] || '';
  const greeting = firstName ? `أهلا ${firstName},` : 'أهلا,';
  const url = absoluteAppUrl(link || '/notifications');
  const settingsUrl = absoluteAppUrl('/dashboard?tab=settings');
  const privacyUrl = absoluteAppUrl('/privacy');
  const termsUrl = absoluteAppUrl('/terms');
  const safeTitle = escapeHtml(title);
  const safeBody = escapeHtml(body);
  const safeUrl = escapeHtml(url);
  const safeGreeting = escapeHtml(greeting);
  const safeSettingsUrl = escapeHtml(settingsUrl);
  const safePrivacyUrl = escapeHtml(privacyUrl);
  const safeTermsUrl = escapeHtml(termsUrl);

  const text = [
    greeting,
    '',
    title,
    body,
    '',
    `افتح HobbyShare: ${url}`,
    '',
    'وصلك هذا حيت إشعارات الإيميل مفعّلة في حسابك على HobbyShare.',
    `طفّيهم: ${settingsUrl}`,
  ]
    .filter((line, index, lines) => !(line === '' && lines[index - 1] === ''))
    .join('\n');

  const html = `<!doctype html>
<html lang="ar" dir="rtl">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${safeTitle}</title>
  </head>
  <body dir="rtl" style="margin:0;padding:0;background:#f4f1ea;color:#161616;font-family:'Segoe UI',Tahoma,Arial,sans-serif;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f4f1ea;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#ffffff;border:1px solid #e5e0d6;border-radius:24px;overflow:hidden;text-align:right;">
            <tr>
              <td style="padding:28px 32px 0;">
                <p style="margin:0;font-size:18px;font-weight:700;letter-spacing:-0.02em;">
                  Hobby<span style="color:#7aa31b;">Share</span>
                </p>
              </td>
            </tr>
            <tr>
              <td style="padding:24px 32px 8px;">
                <p style="margin:0 0 16px;font-size:14px;line-height:22px;color:#6f6b63;">${safeGreeting}</p>
                <h1 style="margin:0 0 12px;font-size:22px;line-height:30px;letter-spacing:-0.02em;">${safeTitle}</h1>
                <p style="margin:0 0 24px;font-size:14px;line-height:22px;color:#4b4842;">${safeBody}</p>
                <a href="${safeUrl}" style="display:inline-block;background:#161616;color:#f4f1ea;text-decoration:none;font-size:13px;font-weight:600;padding:12px 20px;border-radius:999px;">
                  افتح HobbyShare
                </a>
              </td>
            </tr>
            <tr>
              <td style="padding:28px 32px 32px;">
                <div style="border-top:1px solid #ece7dd;padding-top:18px;">
                  <p style="margin:0;font-size:11px;line-height:18px;color:#8a857b;">
                    وصلك هذا حيت إشعارات الإيميل مفعّلة في حسابك على HobbyShare.
                    <a href="${safeSettingsUrl}" style="color:#4b4842;">طفّيهم</a> من إعدادات البروفايل.
                  </p>
                  <p style="margin:8px 0 0;font-size:11px;line-height:18px;color:#8a857b;">
                    <a href="${safePrivacyUrl}" style="color:#6f6b63;">سياسة الخصوصية</a>
                    ·
                    <a href="${safeTermsUrl}" style="color:#6f6b63;">شروط الاستعمال</a>
                  </p>
                </div>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  return { subject: title, text, html };
}

/**
 * Security/account email with one clear action. Deliberately excludes
 * marketing and notification opt-out copy, because these messages are
 * transactional and must always be delivered.
 */
export function renderActionEmail({
  recipientName = '',
  title,
  intro = '',
  actionLabel,
  actionUrl,
  expiryText = '',
  footnote = '',
}) {
  const firstName = recipientName.trim().split(/\s+/)[0] || '';
  const greeting = firstName ? `أهلا ${firstName},` : 'أهلا,';
  const safeTitle = escapeHtml(title);
  const safeIntro = escapeHtml(intro);
  const safeLabel = escapeHtml(actionLabel);
  const safeUrl = escapeHtml(actionUrl);
  const safeExpiry = escapeHtml(expiryText);
  const safeFootnote = escapeHtml(footnote);
  const safeGreeting = escapeHtml(greeting);

  const text = [
    greeting,
    '',
    title,
    intro,
    '',
    `${actionLabel}: ${actionUrl}`,
    expiryText,
    footnote,
    '',
    'إذا ما طلبتش هذا، تنجم تتجاهل الإيميل.',
  ]
    .filter(Boolean)
    .join('\n');

  const html = `<!doctype html>
<html lang="ar" dir="rtl">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${safeTitle}</title>
  </head>
  <body dir="rtl" style="margin:0;padding:0;background:#f4f1ea;color:#161616;font-family:'Segoe UI',Tahoma,Arial,sans-serif;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f4f1ea;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#ffffff;border:1px solid #e5e0d6;border-radius:24px;overflow:hidden;text-align:right;">
            <tr>
              <td style="padding:28px 32px 0;">
                <p style="margin:0;font-size:18px;font-weight:700;letter-spacing:-0.02em;">
                  Hobby<span style="color:#7aa31b;">Share</span>
                </p>
              </td>
            </tr>
            <tr>
              <td style="padding:24px 32px 8px;">
                <p style="margin:0 0 16px;font-size:14px;line-height:22px;color:#6f6b63;">${safeGreeting}</p>
                <h1 style="margin:0 0 12px;font-size:22px;line-height:30px;letter-spacing:-0.02em;">${safeTitle}</h1>
                <p style="margin:0 0 24px;font-size:14px;line-height:22px;color:#4b4842;">${safeIntro}</p>
                <a href="${safeUrl}" style="display:inline-block;background:#161616;color:#f4f1ea;text-decoration:none;font-size:13px;font-weight:600;padding:12px 20px;border-radius:999px;">
                  ${safeLabel}
                </a>
                ${safeExpiry ? `<p style="margin:18px 0 0;font-size:12px;line-height:20px;color:#8a857b;">${safeExpiry}</p>` : ''}
              </td>
            </tr>
            <tr>
              <td style="padding:28px 32px 32px;">
                <div style="border-top:1px solid #ece7dd;padding-top:18px;">
                  <p style="margin:0;font-size:11px;line-height:18px;color:#8a857b;">
                    ${safeFootnote || 'هذا إيميل حساب معاملاتي من HobbyShare.'}
                  </p>
                  <p style="margin:8px 0 0;font-size:11px;line-height:18px;color:#8a857b;">
                    إذا ما طلبتش هذا، تنجم تتجاهلو بلا مشكل.
                  </p>
                </div>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  return { subject: title, text, html };
}
