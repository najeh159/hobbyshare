import { Notification } from '../models/index.js';

/**
 * Creates an in-app notification. Notification failures must never break the
 * rental action that triggered them, so this helper is best-effort.
 */
export async function createNotification({ userId, type = 'system', title, body = '', link = '' }) {
  if (!userId || !title) return null;
  try {
    return await Notification.create({ userId, type, title, body, link });
  } catch (error) {
    console.error('[notify]', error.message);
    return null;
  }
}

export async function createNotifications(items) {
  await Promise.all(items.map((item) => createNotification(item)));
}
