import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const nodeEnv = process.env.NODE_ENV || 'development';

function buildMongoUri() {
  const direct = String(process.env.MONGODB_URI || '').trim();
  if (direct) return direct;

  const host = String(process.env.MONGODB_HOST || '')
    .trim()
    .replace(/^mongodb(\+srv)?:\/\//, '')
    .replace(/\/.*$/, '');
  const user = String(process.env.MONGODB_USER || '').trim();
  const password = process.env.MONGODB_PASSWORD;
  if (!host || !user || password === undefined || password === '') return '';

  const scheme = String(process.env.MONGODB_SCHEME || 'mongodb+srv').replace(/:\/\/$/, '');
  const database = String(process.env.MONGODB_DB || 'hobbyshare').trim();
  const params = String(process.env.MONGODB_PARAMS || 'retryWrites=true&w=majority').trim();

  return `${scheme}://${encodeURIComponent(user)}:${encodeURIComponent(
    password
  )}@${host}/${database}?${params}`;
}

const mongoUri = buildMongoUri();

if (nodeEnv === 'production' && !mongoUri) {
  throw new Error(
    'Set MONGODB_URI, or MONGODB_HOST + MONGODB_USER + MONGODB_PASSWORD, when NODE_ENV=production.'
  );
}

// Render injects the public service URL, so a same-origin deployment works
// without hand-setting CLIENT_ORIGIN or APP_URL.
const renderUrl = process.env.RENDER_EXTERNAL_URL || '';
const clientOrigin = process.env.CLIENT_ORIGIN || renderUrl || 'http://localhost:5173';
const jwtSecret = process.env.JWT_SECRET || 'dev-only-secret-change-me';

if (nodeEnv === 'production' && (jwtSecret === 'dev-only-secret-change-me' || jwtSecret.length < 32)) {
  throw new Error(
    'JWT_SECRET must be set to at least 32 characters when NODE_ENV=production.'
  );
}

export const env = {
  nodeEnv,
  isProd: nodeEnv === 'production',
  port: Number(process.env.PORT || 5000),
  mongoUri: mongoUri || 'mongodb://127.0.0.1:27017/hobbyshare',
  jwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientOrigin,
  appUrl: (process.env.APP_URL || renderUrl || clientOrigin).replace(/\/$/, ''),
  emailTransport: process.env.EMAIL_TRANSPORT || 'console',
  emailFrom: process.env.EMAIL_FROM || 'HobbyShare <notifications@hobbyshare.eu>',
  resendApiKey: process.env.RESEND_API_KEY || '',
  brevoApiKey: process.env.BREVO_API_KEY || '',
  mailjetApiKey: process.env.MAILJET_API_KEY || '',
  mailjetApiSecret: process.env.MAILJET_API_SECRET || '',
  gmailClientId: process.env.GMAIL_CLIENT_ID || '',
  gmailClientSecret: process.env.GMAIL_CLIENT_SECRET || '',
  gmailRefreshToken: (process.env.GMAIL_REFRESH_TOKEN || '').trim(),
  adsenseClient: (() => {
    const raw = String(process.env.ADSENSE_CLIENT || process.env.VITE_ADSENSE_CLIENT || '').trim();
    return /^ca-pub-\d{10,}$/.test(raw) ? raw : '';
  })(),
  adCountries: (() => {
    // Default: supported European countries (see EUROPEAN_COUNTRY_CODES).
    const DEFAULT_COUNTRIES =
      'AL,AD,AT,BY,BE,BA,BG,HR,CY,CZ,DK,EE,FI,FR,DE,GR,HU,IS,IE,IT,XK,LV,LI,LT,LU,MT,MD,MC,ME,NL,MK,NO,PL,PT,RO,RU,SM,RS,SK,SI,ES,SE,CH,TR,UA,GB,VA,AM,AZ,GE,KZ';
    const raw = String(process.env.ADS_COUNTRIES || DEFAULT_COUNTRIES)
      .split(',')
      .map((code) => code.trim().toUpperCase())
      .filter((code) => /^[A-Z]{2}$/.test(code));
    return raw.length ? raw : DEFAULT_COUNTRIES.split(',');
  })(),
  adsCountryOverride: (() => {
    const raw = String(process.env.ADS_COUNTRY_OVERRIDE || '').trim().toUpperCase();
    return /^[A-Z]{2}$/.test(raw) ? raw : '';
  })(),
  cloudinaryCloudName: (process.env.CLOUDINARY_CLOUD_NAME || '').trim(),
  cloudinaryApiKey: (process.env.CLOUDINARY_API_KEY || '').trim(),
  cloudinaryApiSecret: (process.env.CLOUDINARY_API_SECRET || '').trim(),
  cloudinaryFolder: (process.env.CLOUDINARY_FOLDER || 'hobbyshare').trim(),
  vapidPublicKey: (process.env.VAPID_PUBLIC_KEY || '').trim(),
  vapidPrivateKey: (process.env.VAPID_PRIVATE_KEY || '').trim(),
  vapidSubject: (process.env.VAPID_SUBJECT || 'mailto:hello@hobbyshare.eu').trim(),
  remindersEnabled: String(process.env.REMINDERS_ENABLED || 'true').toLowerCase() !== 'false',
  uploadDir: path.resolve(__dirname, '../..', process.env.UPLOAD_DIR || 'uploads'),
  clientDist: path.resolve(__dirname, '../../../client/dist'),
};

export const cloudinaryConfigured = Boolean(
  env.cloudinaryCloudName && env.cloudinaryApiKey && env.cloudinaryApiSecret
);

export const pushConfigured = Boolean(env.vapidPublicKey && env.vapidPrivateKey);

const vapidParts = [env.vapidPublicKey, env.vapidPrivateKey].filter(Boolean).length;
if (vapidParts === 1) {
  console.warn(
    '[push] VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY must both be set; web push is disabled.'
  );
}
if (env.isProd && vapidParts === 0) {
  console.warn(
    '[push] Web push is not configured. Members can still use the site and in-app notifications.'
  );
}

if (env.vapidPublicKey && env.vapidPrivateKey) {
  console.log('[push] Web push VAPID keys detected.');
}

const emailTransport = String(env.emailTransport).trim().toLowerCase();
if (emailTransport === 'resend' && !env.resendApiKey) {
  console.warn('[email] EMAIL_TRANSPORT=resend but RESEND_API_KEY is empty; deliveries will fail.');
}
if (emailTransport === 'brevo' && !env.brevoApiKey) {
  console.warn('[email] EMAIL_TRANSPORT=brevo but BREVO_API_KEY is empty; deliveries will fail.');
}
if (emailTransport === 'mailjet' && (!env.mailjetApiKey || !env.mailjetApiSecret)) {
  console.warn(
    '[email] EMAIL_TRANSPORT=mailjet but MAILJET_API_KEY/MAILJET_API_SECRET are incomplete; deliveries will fail.'
  );
}
if (
  emailTransport === 'gmail' &&
  (!env.gmailClientId || !env.gmailClientSecret || !env.gmailRefreshToken)
) {
  console.warn(
    '[email] EMAIL_TRANSPORT=gmail but GMAIL_CLIENT_ID/GMAIL_CLIENT_SECRET/GMAIL_REFRESH_TOKEN are incomplete; deliveries will fail. Run `npm run gmail-auth` to create the refresh token.'
  );
}

const cloudinaryParts = [
  env.cloudinaryCloudName,
  env.cloudinaryApiKey,
  env.cloudinaryApiSecret,
].filter(Boolean).length;
if (cloudinaryParts > 0 && cloudinaryParts < 3) {
  console.warn(
    '[uploads] CLOUDINARY_CLOUD_NAME/CLOUDINARY_API_KEY/CLOUDINARY_API_SECRET are incomplete; falling back to local disk storage.'
  );
}
if (env.isProd && cloudinaryParts === 0) {
  console.warn(
    '[uploads] Cloudinary is not configured. Uploads are stored on the local filesystem, which is erased when a free Render instance restarts.'
  );
}

export const AUTH_COOKIE = 'hs_token';
