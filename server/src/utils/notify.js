import { Notification, User } from '../models/index.js';
import { renderNotificationEmail } from './emailTemplates.js';
import { sendEmail } from './mailer.js';
import { sendPushToUser } from './push.js';

async function deliverNotificationEmail({ userId, type, title, body, link }) {
  const user = await User.findById(userId).select('name email emailNotifications').lean();
  if (!user?.email || user.emailNotifications === false) return;
  const rendered = renderNotificationEmail({
    recipientName: user.name,
    title,
    body,
    link,
  });
  await sendEmail({
    to: user.email,
    userId,
    type,
    subject: rendered.subject,
    text: rendered.text,
    html: rendered.html,
  });
}

/**
 * Creates an in-app notification and, when the member allows it, a matching
 * transactional email. Notification and email failures must never break the
 * rental action that triggered them, so both paths are best-effort.
 */
export async function createNotification({
  userId,
  type = 'system',
  title,
  body = '',
  link = '',
  email = true,
  push = true,
}) {
  if (!userId || !title) return null;
  try {
    const notification = await Notification.create({ userId, type, title, body, link });
    if (push) {
      sendPushToUser(userId, { title, body, link, tag: type }).catch((error) => {
        console.error('[notify:push]', error.message);
      });
    }
    if (email) {
      deliverNotificationEmail({ userId, type, title, body, link }).catch((error) => {
        console.error('[notify:email]', error.message);
      });
    }
    return notification;
  } catch (error) {
    console.error('[notify]', error.message);
    return null;
  }
}

export async function createNotifications(items) {
  await Promise.all(items.map((item) => createNotification(item)));
}
