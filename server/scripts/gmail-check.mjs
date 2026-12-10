/**
 * Offline check of the Gmail transport: stubs fetch so no real credentials or
 * network are needed, then verifies the RFC 2822 message and token reuse.
 */
process.env.GMAIL_CLIENT_ID = 'client-id.apps.googleusercontent.com';
process.env.GMAIL_CLIENT_SECRET = 'client-secret';
process.env.GMAIL_REFRESH_TOKEN = 'refresh-token';
process.env.EMAIL_FROM = 'HobbyShare najeh@example.com';

const calls = [];
const originalFetch = globalThis.fetch;

globalThis.fetch = async (url, options = {}) => {
  const target = String(url);
  calls.push({ url: target, body: String(options.body || '') });

  if (target.includes('oauth2.googleapis.com')) {
    const params = new URLSearchParams(options.body);
    if (params.get('refresh_token') !== 'refresh-token') {
      return new Response(JSON.stringify({ error: 'invalid_grant' }), { status: 400 });
    }
    return new Response(JSON.stringify({ access_token: 'ya29.fake', expires_in: 3600 }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  if (target.includes('gmail.googleapis.com')) {
    if (options.headers?.Authorization !== 'Bearer ya29.fake') {
      return new Response(JSON.stringify({ error: { code: 401, message: 'Invalid credentials' } }), {
        status: 401,
      });
    }
    return new Response(JSON.stringify({ id: '18c2f4a9b7e6d5c3', threadId: '18c2f4a9' }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  return new Response('{}', { status: 404 });
};

const { deliverWithGmail, buildGmailMessage, parseSender } = await import(
  '../src/utils/mailer.js'
);

const failures = [];
const check = (label, condition, detail = '') => {
  if (!condition) failures.push(`${label}${detail ? ` — ${detail}` : ''}`);
};

const sender = parseSender('HobbyShare najeh@example.com');
check('sender parsed', sender.email === 'najeh@example.com' && sender.name === 'HobbyShare', JSON.stringify(sender));

const mime = buildGmailMessage({
  sender,
  to: 'member@example.com',
  subject: 'Bokning bekräftad — Cykel',
  text: 'Hej! Din bokning är bekräftad.',
  html: '<p>Hej! Din bokning är <strong>bekräftad</strong>.</p>',
});

check('CRLF line endings', mime.includes('\r\n') && !/[^\r]\n/.test(mime));
check('From header', mime.includes('From: HobbyShare <najeh@example.com>'), mime.split('\r\n')[0]);
check('To header', mime.includes('To: member@example.com'));
check('encoded non-ASCII subject', /^Subject: =\?UTF-8\?B\?.+\?=$/m.test(mime));
check('multipart boundary', /Content-Type: multipart\/alternative; boundary="hs-/.test(mime));
check('date header', /^Date: .+GMT$/m.test(mime));

const boundary = /boundary="([^"]+)"/.exec(mime)[1];
const parts = mime.split(`--${boundary}`);
check('two body parts', parts.length === 4, `split=${parts.length}`);
const decode = (part) => {
  const [, body = ''] = part.split('\r\n\r\n');
  return Buffer.from(body.replace(/\r\n/g, ''), 'base64').toString('utf8');
};
check('text part', decode(parts[1]).includes('Din bokning är bekräftad.'), decode(parts[1]).slice(0, 40));
check('html part', decode(parts[2]).includes('bekräftad</strong>'), decode(parts[2]).slice(0, 40));

const first = await deliverWithGmail({
  to: 'member@example.com',
  subject: 'Welcome',
  text: 'Hello',
  html: '<p>Hello</p>',
});
check('send returns provider id', first.providerId === '18c2f4a9b7e6d5c3', JSON.stringify(first));

const second = await deliverWithGmail({
  to: 'member@example.com',
  subject: 'Second',
  text: 'Hello again',
});
check('second send ok', second.providerId === '18c2f4a9b7e6d5c3');

const tokenCalls = calls.filter((call) => call.url.includes('oauth2.googleapis.com')).length;
check('access token reused', tokenCalls === 1, `token requests=${tokenCalls}`);

const sendCall = calls.find((call) => call.url.includes('gmail.googleapis.com'));
const raw = JSON.parse(sendCall.body).raw;
const decoded = Buffer.from(raw, 'base64url').toString('utf8');
check('base64url payload decodes', decoded.startsWith('From: HobbyShare <najeh@example.com>'));

globalThis.fetch = originalFetch;

if (failures.length) {
  console.error(`${failures.length} check(s) failed:`);
  for (const failure of failures) console.error(` - ${failure}`);
  process.exitCode = 1;
} else {
  console.log('All Gmail transport checks passed.');
}
