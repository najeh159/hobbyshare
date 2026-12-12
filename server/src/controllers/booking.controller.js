import mongoose from 'mongoose';
import { Booking, Listing, Message, Review } from '../models/index.js';
import { BOOKING_STATUSES, HANDOVER_CHECKLISTS } from '../constants.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  daysInclusive,
  parseDateOnly,
  rangesOverlap,
  startOfTodayUTC,
} from '../utils/dates.js';
import { roundMoney } from '../utils/currency.js';
import { withLock } from '../utils/lock.js';
import { createNotification, createNotifications } from '../utils/notify.js';
import { serializeBooking } from '../utils/serialize.js';

const BOOKING_POPULATE = [
  { path: 'listingId', select: 'title images location dailyPrice currency status' },
  { path: 'renterId', select: 'name avatar location' },
  { path: 'ownerId', select: 'name avatar location' },
];

const shortDate = (value) => new Date(value).toISOString().slice(0, 10);

async function messageStats(bookingIds, userId) {
  if (!bookingIds.length) return new Map();
  const rows = await Message.aggregate([
    { $match: { bookingId: { $in: bookingIds } } },
    {
      $group: {
        _id: '$bookingId',
        count: { $sum: 1 },
        unread: {
          $sum: {
            $cond: [
              {
                $and: [
                  { $ne: ['$senderId', userId] },
                  { $eq: ['$readAt', null] },
                ],
              },
              1,
              0,
            ],
          },
        },
      },
    },
  ]);
  return new Map(rows.map((row) => [String(row._id), row]));
}

async function respondWithBooking(res, id, userId, status = 200) {
  const booking = await Booking.findById(id).populate(BOOKING_POPULATE);
  if (!booking) throw new ApiError(404, 'This rental request could not be found.');
  const [hasReview, stats] = await Promise.all([
    Review.exists({ bookingId: booking._id, authorId: userId }),
    messageStats([booking._id], userId),
  ]);
  const row = stats.get(String(booking._id));
  res.status(status).json({
    booking: serializeBooking(booking, {
      hasReview: Boolean(hasReview),
      messageCount: row?.count || 0,
      unreadMessages: row?.unread || 0,
    }),
  });
}

export const createBooking = asyncHandler(async (req, res) => {
  const { listingId, startDate, endDate } = req.body;
  if (!mongoose.isValidObjectId(listingId)) throw new ApiError(404, 'This listing could not be found.');

  const listing = await Listing.findById(listingId);
  if (!listing) throw new ApiError(404, 'This listing could not be found.');
  if (listing.ownerId.equals(req.user._id)) {
    throw new ApiError(400, 'You cannot rent your own listing.');
  }
  if (listing.status !== 'active' || listing.hidden) {
    throw new ApiError(409, 'This item is not accepting rental requests right now.');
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

  const blocked = (listing.blockedRanges || []).some((range) =>
    rangesOverlap(start, end, new Date(range.startDate), new Date(range.endDate))
  );
  if (blocked) {
    throw new ApiError(409, 'The owner has blocked those dates. Try another window.');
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

  await createNotification({
    userId: listing.ownerId,
    type: 'booking',
    title: 'New rental request',
    body: `${req.user.name} wants to rent “${listing.title}” from ${startDate} to ${endDate}.`,
    link: '/dashboard?tab=incoming',
  });

  await respondWithBooking(res, booking._id, req.user._id, 201);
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

  const [reviewSet, stats] = await Promise.all([
    Review.find({ bookingId: { $in: bookings.map((b) => b._id) }, authorId: req.user._id })
      .select('bookingId')
      .lean(),
    messageStats(
      bookings.map((b) => b._id),
      req.user._id
    ),
  ]);
  const reviewed = new Set(reviewSet.map((r) => String(r.bookingId)));

  res.json({
    bookings: bookings.map((b) => {
      const row = stats.get(String(b._id));
      return serializeBooking(b, {
        hasReview: reviewed.has(String(b._id)),
        messageCount: row?.count || 0,
        unreadMessages: row?.unread || 0,
      });
    }),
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

  let rejected = [];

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

    rejected = await Booking.find({
      _id: { $ne: booking._id },
      listingId: booking.listingId,
      status: 'pending',
      startDate: { $lte: booking.endDate },
      endDate: { $gte: booking.startDate },
    })
      .select('renterId')
      .lean();

    booking.status = 'accepted';
    await booking.save();

    if (rejected.length) {
      await Booking.updateMany(
        { _id: { $in: rejected.map((row) => row._id) } },
        { $set: { status: 'rejected' } }
      );
    }
  });

  const listing = await Listing.findById(initial.listingId).select('title').lean();
  const title = listing?.title || 'your rental';
  const dateRange = `${shortDate(initial.startDate)} to ${shortDate(initial.endDate)}`;

  await createNotifications([
    {
      userId: initial.renterId,
      type: 'booking',
      title: 'Your rental was accepted',
      body: `“${title}” is confirmed for ${dateRange}. Message the owner to arrange handover.`,
      link: '/dashboard?tab=active',
    },
    ...rejected.map((row) => ({
      userId: row.renterId,
      type: 'booking',
      title: 'A request was declined',
      body: `“${title}” was booked by someone else for overlapping dates.`,
      link: '/dashboard?tab=requests',
    })),
  ]);

  await respondWithBooking(res, id, req.user._id);
});

export const rejectBooking = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) throw new ApiError(404, 'This rental request could not be found.');

  const booking = await Booking.findById(id).populate('listingId', 'title');
  if (!booking) throw new ApiError(404, 'This rental request could not be found.');
  if (!booking.ownerId.equals(req.user._id)) {
    throw new ApiError(403, 'Only the owner can respond to this request.');
  }
  if (booking.status !== 'pending') {
    throw new ApiError(409, `This request is already ${booking.status}.`);
  }

  booking.status = 'rejected';
  await booking.save();

  await createNotification({
    userId: booking.renterId,
    type: 'booking',
    title: 'Your request was declined',
    body: `The owner declined “${booking.listingId?.title || 'this rental'}” for your dates.`,
    link: '/dashboard?tab=requests',
  });

  await respondWithBooking(res, id, req.user._id);
});

export const cancelBooking = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) throw new ApiError(404, 'This rental request could not be found.');

  const booking = await Booking.findById(id).populate('listingId', 'title');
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

  await createNotification({
    userId: isRenter ? booking.ownerId : booking.renterId,
    type: 'booking',
    title: isRenter ? 'A rental request was withdrawn' : 'The owner cancelled a rental',
    body: `“${booking.listingId?.title || 'A rental'}” (${shortDate(booking.startDate)} to ${shortDate(booking.endDate)}) was cancelled.`,
    link: isRenter ? '/dashboard?tab=incoming' : '/dashboard?tab=requests',
  });

  await respondWithBooking(res, id, req.user._id);
});

export const toggleHandoverItem = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) throw new ApiError(404, 'This rental request could not be found.');

  const booking = await Booking.findById(id);
  if (!booking) throw new ApiError(404, 'This rental request could not be found.');

  const isOwner = booking.ownerId.equals(req.user._id);
  const isRenter = booking.renterId.equals(req.user._id);
  if (!isOwner && !isRenter) {
    throw new ApiError(403, 'You are not part of this rental.');
  }
  if (!['accepted', 'completed'].includes(booking.status)) {
    throw new ApiError(409, 'The handover checklist opens once a rental is accepted.');
  }

  const role = isOwner ? 'owner' : 'renter';
  const item = String(req.body.item || '');
  const allowed = HANDOVER_CHECKLISTS[role].some((entry) => entry.key === item);
  if (!allowed) throw new ApiError(400, 'That checklist item is not valid.');

  if (!booking.handover) booking.handover = {};
  if (!(booking.handover[role] instanceof Map)) {
    booking.handover[role] = new Map(Object.entries(booking.handover[role] || {}));
  }

  if (req.body.done) booking.handover[role].set(item, new Date());
  else booking.handover[role].delete(item);
  booking.handover.updatedAt = new Date();
  booking.markModified(`handover.${role}`);

  await booking.save();
  await respondWithBooking(res, id, req.user._id);
});

export const completeBooking = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) throw new ApiError(404, 'This rental request could not be found.');

  const booking = await Booking.findById(id).populate('listingId', 'title');
  if (!booking) throw new ApiError(404, 'This rental request could not be found.');
  if (!booking.ownerId.equals(req.user._id)) {
    throw new ApiError(403, 'Only the owner can mark this rental as completed.');
  }
  if (booking.status !== 'accepted') {
    throw new ApiError(409, 'Only accepted rentals can be marked as completed.');
  }

  booking.status = 'completed';
  await booking.save();

  await createNotification({
    userId: booking.renterId,
    type: 'booking',
    title: 'Rental completed',
    body: `“${booking.listingId?.title || 'Your rental'}” is marked completed. Leave a review for the owner.`,
    link: '/dashboard?tab=requests',
  });

  await respondWithBooking(res, id, req.user._id);
});
