import mongoose from 'mongoose';
import { Booking, Listing, Message } from '../models/index.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { createNotification } from '../utils/notify.js';
import { clearOwnerResponseCache } from '../utils/responseTime.js';
import { serializeMessage } from '../utils/serialize.js';

async function loadBookingForParticipant(id, userId) {
  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(404, 'This rental request could not be found.');
  }
  const booking = await Booking.findById(id);
  if (!booking) throw new ApiError(404, 'This rental request could not be found.');

  const isRenter = booking.renterId.equals(userId);
  const isOwner = booking.ownerId.equals(userId);
  if (!isRenter && !isOwner) {
    throw new ApiError(403, 'You are not part of this rental conversation.');
  }
  return booking;
}

export const listMessages = asyncHandler(async (req, res) => {
  const booking = await loadBookingForParticipant(req.params.id, req.user._id);

  await Message.updateMany(
    { bookingId: booking._id, senderId: { $ne: req.user._id }, readAt: null },
    { $set: { readAt: new Date() } }
  );

  const messages = await Message.find({ bookingId: booking._id })
    .sort({ createdAt: 1 })
    .limit(300)
    .populate('senderId', 'name avatar location')
    .lean();

  res.json({
    messages: messages.map(serializeMessage),
    bookingId: String(booking._id),
  });
});

export const sendMessage = asyncHandler(async (req, res) => {
  const booking = await loadBookingForParticipant(req.params.id, req.user._id);
  if (['rejected', 'cancelled'].includes(booking.status)) {
    throw new ApiError(409, 'This rental is closed, so messaging is no longer available.');
  }

  const message = await Message.create({
    bookingId: booking._id,
    senderId: req.user._id,
    body: req.body.body,
  });
  await message.populate('senderId', 'name avatar location');

  const recipientId = booking.renterId.equals(req.user._id) ? booking.ownerId : booking.renterId;
  if (booking.ownerId.equals(req.user._id)) {
    clearOwnerResponseCache(req.user._id);
  }
  const listing = await Listing.findById(booking.listingId).select('title').lean();
  const firstName = req.user.name.split(' ')[0];

  await createNotification({
    userId: recipientId,
    type: 'message',
    title: `New message from ${firstName}`,
    body: listing?.title
      ? `${listing.title}: ${req.body.body.slice(0, 120)}`
      : req.body.body.slice(0, 120),
    link: `/dashboard?tab=messages&booking=${booking._id}`,
  });

  res.status(201).json({ message: serializeMessage(message) });
});

export const getConversationSummary = asyncHandler(async (req, res) => {
  const booking = await loadBookingForParticipant(req.params.id, req.user._id);
  const [messageCount, unread] = await Promise.all([
    Message.countDocuments({ bookingId: booking._id }),
    Message.countDocuments({
      bookingId: booking._id,
      senderId: { $ne: req.user._id },
      readAt: null,
    }),
  ]);
  res.json({ messageCount, unreadMessages: unread });
});
