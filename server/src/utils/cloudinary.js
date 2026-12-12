import crypto from 'node:crypto';
import { cloudinaryConfigured, env } from '../config/env.js';

const UPLOAD_TIMEOUT_MS = 30000;

/**
 * Uploads one image buffer to Cloudinary using a signed request. Implemented
 * with fetch + FormData so the server keeps a tiny dependency footprint.
 */
export async function uploadToCloudinary(buffer, mimetype, originalname = 'photo') {
  if (!cloudinaryConfigured) throw new Error('Cloudinary is not configured.');

  const timestamp = Math.floor(Date.now() / 1000);
  const folder = env.cloudinaryFolder;
  const params = { folder, timestamp };

  // Cloudinary signs alphabetically sorted parameters followed by the secret.
  const toSign = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join('&');
  const signature = crypto
    .createHash('sha1')
    .update(`${toSign}${env.cloudinaryApiSecret}`)
    .digest('hex');

  const form = new FormData();
  form.append('file', new Blob([buffer], { type: mimetype }), originalname);
  form.append('api_key', env.cloudinaryApiKey);
  form.append('timestamp', String(timestamp));
  form.append('folder', folder);
  form.append('signature', signature);

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), UPLOAD_TIMEOUT_MS);
  try {
    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${encodeURIComponent(env.cloudinaryCloudName)}/image/upload`,
      { method: 'POST', body: form, signal: controller.signal }
    );
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.secure_url) {
      throw new Error(data?.error?.message || `Cloudinary returned ${response.status}.`);
    }
    return data.secure_url;
  } finally {
    clearTimeout(timeout);
  }
}
