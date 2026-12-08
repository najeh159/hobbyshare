import mongoose from 'mongoose';
import { Notification } from '../models/index.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { serializeNotification } from '../utils/serialize.js';

export const listNotifications = asyncHandler(async (req, res) => {
  const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 20));
  const [notifications, unreadCount] = await Promise.all([
    Notification.find({ userId: req.user._id }).sort({ createdAt: -1 }).limit(limit).lean(),
    Notification.countDocuments({ userId: req.user._id, readAt: null }),
  ]);

  res.json({
    notifications: notifications.map(serializeNotification),
    unreadCount,
  });
});

export const markNotificationRead = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) throw new ApiError(404, 'This notification could not be found.');

  const notification = await Notification.findOneAndUpdate(
    { _id: id, userId: req.user._id },
    { $set: { readAt: new Date() } },
    { new: true }
  );
  if (!notification) throw new ApiError(404, 'This notification could not be found.');

  const unreadCount = await Notification.countDocuments({ userId: req.user._id, readAt: null });
  res.json({ notification: serializeNotification(notification), unreadCount });
});

export const markAllNotificationsRead = asyncHandler(async (req, res) => {
  await Notification.updateMany(
    { userId: req.user._id, readAt: null },
    { $set: { readAt: new Date() } }
  );
  res.json({ unreadCount: 0 });
});

export const clearReadNotifications = asyncHandler(async (req, res) => {
  await Notification.deleteMany({ userId: req.user._id, readAt: { $ne: null } });
  res.json({ message: 'Read notifications cleared.' });
});
