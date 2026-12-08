import mongoose from 'mongoose';
import { Booking, Review } from '../models/index.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { createNotification } from '../utils/notify.js';
import { serializeReview } from '../utils/serialize.js';

export const createReview = asyncHandler(async (req, res) => {
  const { bookingId, rating, comment } = req.body;
  if (!mongoose.isValidObjectId(bookingId)) {
    throw new ApiError(404, 'This rental request could not be found.');
  }

  const booking = await Booking.findById(bookingId);
  if (!booking) throw new ApiError(404, 'This rental request could not be found.');

  if (!booking.renterId.equals(req.user._id)) {
    throw new ApiError(403, 'Only the renter can review this rental.');
  }
  if (booking.status !== 'completed') {
    throw new ApiError(400, 'You can review a rental once it has been completed.');
  }

  const existing = await Review.exists({ bookingId: booking._id });
  if (existing) throw new ApiError(409, 'You have already reviewed this rental.');

  const review = await Review.create({
    bookingId: booking._id,
    authorId: req.user._id,
    targetUserId: booking.ownerId,
    rating,
    comment,
  });

  await review.populate('authorId', 'name avatar location');

  await createNotification({
    userId: booking.ownerId,
    type: 'review',
    title: 'You received a new review',
    body: `${req.user.name} rated the rental ${rating}/5.`,
    link: `/profile/${booking.ownerId}`,
  });

  res.status(201).json({ review: serializeReview(review) });
});
