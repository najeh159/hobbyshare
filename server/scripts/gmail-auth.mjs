/**
 * One-time helper that turns a Google Cloud OAuth client into a Gmail
 * refresh token for HobbyShare.
 *
 *   npm run gmail-auth
 *
 * It asks for the client id/secret (or reads GMAIL_CLIENT_ID and
 * GMAIL_CLIENT_SECRET), opens Google's consent screen in your browser, and
 * prints the refresh token to paste into server/.env and Render.
 *
 * Sending happens through the Gmail HTTPS API (port 443), because Render's
 * free tier blocks every SMTP port. No domain and no paid plan required.
 */
import http from 'node:http';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';

const SCOPE = 'https://www.googleapis.com/auth/gmail.send';
const AUTH_ENDPOINT = 'https://accounts.google.com/o/oauth2/v2/auth';
const TOKEN_ENDPOINT = 'https://oauth2.googleapis.com/token';
const TIMEOUT_MS = 5 * 60 * 1000;

function openBrowser(url) {
  try {
    if (process.platform === 'win32') {
      spawn('cmd', ['/c', 'start', '', url], { detached: true, stdio: 'ignore' }).unref();
    } else if (process.platform === 'darwin') {
      spawn('open', [url], { detached: true, stdio: 'ignore' }).unref();
    } else {
      spawn('xdg-open', [url], { detached: true, stdio: 'ignore' }).unref();
    }
  } catch {
    // Printing the URL is enough when no browser can be opened.
  }
}

async function exchangeCode({ code, clientId, clientSecret, redirectUri }) {
  const response = await fetch(TOKEN_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUri,
      grant_type: 'authorization_code',
    }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.refresh_token) {
    const reason = data?.error_description || data?.error || `HTTP ${response.status}`;
    throw new Error(reason);
  }
  return data.refresh_token;
}

const rl = createInterface({ input: stdin, output: stdout });
const clientId =
  (process.env.GMAIL_CLIENT_ID || '').trim() ||
  (await rl.question('Google OAuth client ID: ')).trim();
const clientSecret =
  (process.env.GMAIL_CLIENT_SECRET || '').trim() ||
  (await rl.question('Google OAuth client secret: ')).trim();
rl.close();

if (!clientId || !clientSecret) {
  console.error('\nBoth the client ID and the client secret are required.');
  process.exit(1);
}

const state = crypto.randomUUID();

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://127.0.0.1');
  const send = (status, message) => {
    res.writeHead(status, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(
      `<!doctype html><meta charset="utf-8"><title>HobbyShare email</title>` +
        `<div style="font-family:system-ui;max-width:34rem;margin:4rem auto;line-height:1.5">` +
        `<h1 style="font-size:1.25rem">${message}</h1>` +
        `<p>You can close this tab and return to the terminal.</p></div>`
    );
  };

  if (url.pathname !== '/') {
    send(404, 'Not found.');
    return;
  }

  if (url.searchParams.get('state') !== state) {
    send(400, 'This authorization link did not come from this terminal.');
    console.error('\nState mismatch: open the URL printed above and try again.');
    server.close();
    process.exitCode = 1;
    return;
  }

  const denied = url.searchParams.get('error');
  if (denied) {
    send(400, 'Google did not grant access.');
    console.error(`\nAuthorization failed: ${denied}`);
    server.close();
    process.exitCode = 1;
    return;
  }

  const code = url.searchParams.get('code');
  if (!code) {
    send(400, 'Missing authorization code.');
    return;
  }

  try {
    const redirectUri = `http://127.0.0.1:${server.address().port}`;
    const refreshToken = await exchangeCode({ code, clientId, clientSecret, redirectUri });
    send(200, 'HobbyShare can now send email through your Gmail account.');

    console.log('\nRefresh token created. Add these to server/.env and to Render → Environment:\n');
    console.log(`EMAIL_TRANSPORT=gmail`);
    console.log(`GMAIL_CLIENT_ID=${clientId}`);
    console.log(`GMAIL_CLIENT_SECRET=${clientSecret}`);
    console.log(`GMAIL_REFRESH_TOKEN=${refreshToken}`);
    console.log(
      `\nKeep EMAIL_FROM on the same Gmail address you approved (name and < > are optional).\n` +
        `Then restart the API or let Render redeploy, and use Admin → Emails → Send test email.\n`
    );
    server.close();
  } catch (error) {
    send(500, 'Google rejected the token exchange.');
    console.error(`\nToken exchange failed: ${error.message}`);
    if (/redirect_uri_mismatch|invalid_client/i.test(error.message)) {
      console.error(
        'Check that the OAuth client type is "Desktop app". Web-application clients only accept the redirect URLs registered for them.\n'
      );
    }
    server.close();
    process.exitCode = 1;
  }
});

await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const redirectUri = `http://127.0.0.1:${server.address().port}`;

const authUrl =
  `${AUTH_ENDPOINT}?` +
  new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: SCOPE,
    access_type: 'offline',
    prompt: 'consent',
    include_granted_scopes: 'true',
    state,
  }).toString();

console.log('\nOpen this URL if the browser does not start automatically:\n');
console.log(authUrl);
console.log(
  '\nSign in with the Gmail account you want HobbyShare to send from. ' +
    'If Google warns that the app is unverified, choose Advanced → Go to the app and approve.\n'
);
openBrowser(authUrl);

const timeout = setTimeout(() => {
  console.error('\nNo response from Google after 5 minutes. Run `npm run gmail-auth` again.');
  server.close();
  process.exit(1);
}, TIMEOUT_MS);
timeout.unref();
