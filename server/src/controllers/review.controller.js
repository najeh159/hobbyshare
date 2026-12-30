import mongoose from 'mongoose';
import { Booking, Review } from '../models/index.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { createNotification } from '../utils/notify.js';
import { serializeReview } from '../utils/serialize.js';

/**
 * Both sides of a completed rental can review each other exactly once:
 * the renter reviews the owner, and the owner reviews the renter.
 */
export const createReview = asyncHandler(async (req, res) => {
  const { bookingId, rating, comment } = req.body;
  if (!mongoose.isValidObjectId(bookingId)) {
    throw new ApiError(404, 'This rental request was not found.');
  }

  const booking = await Booking.findById(bookingId);
  if (!booking) throw new ApiError(404, 'This rental request was not found.');

  const isRenter = booking.renterId.equals(req.user._id);
  const isOwner = booking.ownerId.equals(req.user._id);
  if (!isRenter && !isOwner) {
    throw new ApiError(403, 'Only the renter or the owner can review this rental.');
  }
  if (booking.status !== 'completed') {
    throw new ApiError(400, 'You can only review the rental after it is completed.');
  }

  const existing = await Review.exists({ bookingId: booking._id, authorId: req.user._id });
  if (existing) throw new ApiError(409, 'You have already reviewed this rental.');

  const authorRole = isRenter ? 'renter' : 'owner';
  const targetUserId = isRenter ? booking.ownerId : booking.renterId;

  const review = await Review.create({
    bookingId: booking._id,
    authorId: req.user._id,
    targetUserId,
    authorRole,
    rating,
    comment,
  });

  await review.populate('authorId', 'name avatar location');

  await createNotification({
    userId: targetUserId,
    type: 'review',
    title: 'You have a new review',
    body:
      authorRole === 'renter'
        ? `${req.user.name} rated the rental ${rating}/5.`
        : `${req.user.name} rated you as a renter ${rating}/5.`,
    link: `/profile/${targetUserId}`,
  });

  res.status(201).json({ review: serializeReview(review) });
});
