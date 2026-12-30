import { PushSubscription } from '../models/index.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { isPushReady, pushPublicKey, sendPushToUser } from '../utils/push.js';

export const getPushPublicKey = asyncHandler(async (req, res) => {
  res.json({ enabled: isPushReady(), publicKey: pushPublicKey() });
});

export const getPushStatus = asyncHandler(async (req, res) => {
  const devices = await PushSubscription.countDocuments({ userId: req.user._id });
  res.json({ enabled: isPushReady(), devices });
});

export const subscribePush = asyncHandler(async (req, res) => {
  if (!isPushReady()) {
    throw new ApiError(503, 'Browser notifications are not properly configured on this server.');
  }

  const { endpoint, keys } = req.body;
  const subscription = await PushSubscription.findOneAndUpdate(
    { endpoint },
    {
      $set: {
        userId: req.user._id,
        keys: { p256dh: keys.p256dh, auth: keys.auth },
        userAgent: String(req.get('user-agent') || '').slice(0, 300),
        failureCount: 0,
      },
    },
    { returnDocument: 'after', upsert: true, setDefaultsOnInsert: true }
  );

  res.status(201).json({ subscribed: true, id: String(subscription._id) });
});

export const unsubscribePush = asyncHandler(async (req, res) => {
  const result = await PushSubscription.deleteOne({
    endpoint: req.body.endpoint,
    userId: req.user._id,
  });
  res.json({ subscribed: false, removed: result.deletedCount || 0 });
});

export const sendTestPush = asyncHandler(async (req, res) => {
  if (!isPushReady()) {
    throw new ApiError(503, 'Browser notifications are not properly configured on this server.');
  }
  const result = await sendPushToUser(req.user._id, {
    title: 'HobbyShare Notifications Enabled',
    body: 'You will receive alerts in your browser for rental requests, messages, and reminders.',
    link: '/notifications',
    tag: 'push-test',
  });
  if (!result.sent) {
    throw new ApiError(409, 'No subscribed device responded. Please re-enable notifications.');
  }
  res.json({ sent: result.sent });
});
