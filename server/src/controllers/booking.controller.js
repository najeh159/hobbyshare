import mongoose from 'mongoose';
import { Booking, Listing, Review } from '../models/index.js';
import { BOOKING_STATUSES } from '../constants.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  daysInclusive,
  parseDateOnly,
  startOfTodayUTC,
} from '../utils/dates.js';
import { roundMoney } from '../utils/currency.js';
import { withLock } from '../utils/lock.js';
import { serializeBooking } from '../utils/serialize.js';

const BOOKING_POPULATE = [
  { path: 'listingId', select: 'title images location dailyPrice currency' },
  { path: 'renterId', select: 'name avatar location' },
  { path: 'ownerId', select: 'name avatar location' },
];

async function respondWithBooking(res, id, status = 200) {
  const booking = await Booking.findById(id).populate(BOOKING_POPULATE);
  if (!booking) throw new ApiError(404, 'This rental request could not be found.');
  const hasReview = Boolean(await Review.exists({ bookingId: booking._id }));
  res.status(status).json({ booking: serializeBooking(booking, { hasReview }) });
}

export const createBooking = asyncHandler(async (req, res) => {
  const { listingId, startDate, endDate } = req.body;
  if (!mongoose.isValidObjectId(listingId)) throw new ApiError(404, 'This listing could not be found.');

  const listing = await Listing.findById(listingId);
  if (!listing) throw new ApiError(404, 'This listing could not be found.');
  if (listing.ownerId.equals(req.user._id)) {
    throw new ApiError(400, 'You cannot rent your own listing.');
  }

  const start = parseDateOnly(startDate);
  const end = parseDateOnly(endDate);
  if (!start || !end) throw new ApiError(400, 'Choose valid rental dates.');
  if (end < start) {
    throw new ApiError(400, 'The return date must be on or after the pick-up date.');
  }
  if (start < startOfTodayUTC()) {
    throw new ApiError(400, 'The rental start date cannot be in the past.');
  }

  const availableFrom = new Date(listing.availability.from);
  const availableTo = new Date(listing.availability.to);
  if (start < availableFrom || end > availableTo) {
    throw new ApiError(409, 'Those dates are outside the owner’s availability window.');
  }

  const conflict = await Booking.findOne({
    listingId: listing._id,
    status: 'accepted',
    startDate: { $lte: end },
    endDate: { $gte: start },
  }).lean();
  if (conflict) {
    throw new ApiError(409, 'This item is already booked for those dates. Try another window.');
  }

  const duplicate = await Booking.exists({
    listingId: listing._id,
    renterId: req.user._id,
    status: 'pending',
    startDate: { $lte: end },
    endDate: { $gte: start },
  });
  if (duplicate) {
    throw new ApiError(409, 'You already have a pending request for these dates.');
  }

  const days = daysInclusive(start, end);
  const booking = await Booking.create({
    listingId: listing._id,
    renterId: req.user._id,
    ownerId: listing.ownerId,
    startDate: start,
    endDate: end,
    days,
    totalPrice: roundMoney(listing.dailyPrice * days),
    currency: listing.currency,
    status: 'pending',
  });

  await respondWithBooking(res, booking._id, 201);
});

export const listMyBookings = asyncHandler(async (req, res) => {
  const role = req.query.role === 'owner' ? 'owner' : 'renter';
  const query = role === 'owner' ? { ownerId: req.user._id } : { renterId: req.user._id };

  const statuses = String(req.query.status || '')
    .split(',')
    .filter((s) => BOOKING_STATUSES.includes(s));
  if (statuses.length) query.status = { $in: statuses };

  const bookings = await Booking.find(query)
    .sort({ createdAt: -1 })
    .populate(BOOKING_POPULATE)
    .lean();

  const reviewSet = new Set(
    (
      await Review.find({ bookingId: { $in: bookings.map((b) => b._id) } })
        .select('bookingId')
        .lean()
    ).map((r) => String(r.bookingId))
  );

  res.json({
    bookings: bookings.map((b) =>
      serializeBooking(b, { hasReview: reviewSet.has(String(b._id)) })
    ),
  });
});

export const acceptBooking = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) throw new ApiError(404, 'This rental request could not be found.');

  const initial = await Booking.findById(id).lean();
  if (!initial) throw new ApiError(404, 'This rental request could not be found.');
  if (!initial.ownerId.equals(req.user._id)) {
    throw new ApiError(403, 'Only the owner can respond to this request.');
  }

  await withLock(`listing:${initial.listingId}`, async () => {
    const booking = await Booking.findById(id);
    if (!booking) throw new ApiError(404, 'This rental request could not be found.');
    if (!booking.ownerId.equals(req.user._id)) {
      throw new ApiError(403, 'Only the owner can respond to this request.');
    }
    if (booking.status !== 'pending') {
      throw new ApiError(409, `This request is already ${booking.status}.`);
    }

    const conflict = await Booking.findOne({
      _id: { $ne: booking._id },
      listingId: booking.listingId,
      status: 'accepted',
      startDate: { $lte: booking.endDate },
      endDate: { $gte: booking.startDate },
    }).lean();
    if (conflict) {
      throw new ApiError(
        409,
        'Another rental is already accepted for overlapping dates. Decline this request instead.'
      );
    }

    booking.status = 'accepted';
    await booking.save();

    await Booking.updateMany(
      {
        _id: { $ne: booking._id },
        listingId: booking.listingId,
        status: 'pending',
        startDate: { $lte: booking.endDate },
        endDate: { $gte: booking.startDate },
      },
      { $set: { status: 'rejected' } }
    );
  });

  await respondWithBooking(res, id);
});

export const rejectBooking = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) throw new ApiError(404, 'This rental request could not be found.');

  const booking = await Booking.findById(id);
  if (!booking) throw new ApiError(404, 'This rental request could not be found.');
  if (!booking.ownerId.equals(req.user._id)) {
    throw new ApiError(403, 'Only the owner can respond to this request.');
  }
  if (booking.status !== 'pending') {
    throw new ApiError(409, `This request is already ${booking.status}.`);
  }

  booking.status = 'rejected';
  await booking.save();

  await respondWithBooking(res, id);
});

export const cancelBooking = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) throw new ApiError(404, 'This rental request could not be found.');

  const booking = await Booking.findById(id);
  if (!booking) throw new ApiError(404, 'This rental request could not be found.');

  const isRenter = booking.renterId.equals(req.user._id);
  const isOwner = booking.ownerId.equals(req.user._id);
  if (!isRenter && !isOwner) {
    throw new ApiError(403, 'You cannot cancel this rental.');
  }
  if (!['pending', 'accepted'].includes(booking.status)) {
    throw new ApiError(409, `This rental is already ${booking.status}.`);
  }

  booking.status = 'cancelled';
  await booking.save();

  await respondWithBooking(res, id);
});

export const completeBooking = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) throw new ApiError(404, 'This rental request could not be found.');

  const booking = await Booking.findById(id);
  if (!booking) throw new ApiError(404, 'This rental request could not be found.');
  if (!booking.ownerId.equals(req.user._id)) {
    throw new ApiError(403, 'Only the owner can mark this rental as completed.');
  }
  if (booking.status !== 'accepted') {
    throw new ApiError(409, 'Only accepted rentals can be marked as completed.');
  }

  booking.status = 'completed';
  await booking.save();

  await respondWithBooking(res, id);
});
