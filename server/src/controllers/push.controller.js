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
    throw new ApiError(503, 'إشعارات المتصفح مازال ما مضبوطينش في السيرفر هذا.');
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
    throw new ApiError(503, 'إشعارات المتصفح مازال ما مضبوطينش في السيرفر هذا.');
  }
  const result = await sendPushToUser(req.user._id, {
    title: 'إشعارات HobbyShare مفعّلة',
    body: 'باش يوصلك تنبيه في المتصفح على طلبات الكراء، الرسائل والتذكيرات.',
    link: '/notifications',
    tag: 'push-test',
  });
  if (!result.sent) {
    throw new ApiError(409, 'حتى جهاز مشترك ما ردّش. عاود فعّل الإشعارات.');
  }
  res.json({ sent: result.sent });
});
