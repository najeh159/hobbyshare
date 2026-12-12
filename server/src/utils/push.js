import * as webpush from 'web-push';
import { env, pushConfigured } from '../config/env.js';
import { PushSubscription } from '../models/index.js';

let ready = false;
if (pushConfigured) {
  try {
    webpush.setVapidDetails(env.vapidSubject, env.vapidPublicKey, env.vapidPrivateKey);
    ready = true;
  } catch (error) {
    console.error('[push] Invalid VAPID keys:', error.message);
  }
}

export function isPushReady() {
  return ready;
}

export function pushPublicKey() {
  return ready ? env.vapidPublicKey : '';
}

/**
 * Delivers a browser notification to every device a member has registered.
 * Delivery is best-effort: a stale subscription must never break the rental
 * action that produced the notification.
 */
export async function sendPushToUser(userId, { title, body = '', link = '', tag = '' } = {}) {
  if (!ready || !userId || !title) return { sent: 0 };

  let subscriptions = [];
  try {
    subscriptions = await PushSubscription.find({ userId }).lean();
  } catch (error) {
    console.error('[push:lookup]', error.message);
    return { sent: 0 };
  }
  if (!subscriptions.length) return { sent: 0 };

  const payload = JSON.stringify({
    title: String(title).slice(0, 120),
    body: String(body || '').slice(0, 300),
    link: link || '/notifications',
    tag: tag || 'hobbyshare',
  });

  let sent = 0;
  await Promise.all(
    subscriptions.map(async (subscription) => {
      try {
        await webpush.sendNotification(
          {
            endpoint: subscription.endpoint,
            keys: subscription.keys,
          },
          payload,
          { TTL: 24 * 60 * 60 }
        );
        sent += 1;
        await PushSubscription.updateOne(
          { _id: subscription._id },
          { $set: { lastUsedAt: new Date(), failureCount: 0 } }
        ).catch(() => {});
      } catch (error) {
        const status = error?.statusCode;
        if (status === 404 || status === 410) {
          await PushSubscription.deleteOne({ _id: subscription._id }).catch(() => {});
          return;
        }
        console.error('[push:send]', status || error.message);
        await PushSubscription.updateOne(
          { _id: subscription._id },
          { $inc: { failureCount: 1 } }
        ).catch(() => {});
      }
    })
  );

  return { sent };
}
