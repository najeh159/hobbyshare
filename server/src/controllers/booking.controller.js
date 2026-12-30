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
function assertListingBookable(listing, booking) {
  if (!listing) {
    throw new ApiError(404, 'Listing not found.')
  }
  if (listing.status !== 'active' || listing.hidden) {
    throw new ApiError(409, 'This listing is not available for booking right now.')
  }
  if (
    booking.startDate < new Date(listing.availability.from) ||
    booking.endDate > new Date(listing.availability.to)
  ) {
    throw new ApiError(409, 'Selected dates are outside the availability range of the listing.')
  }
  const blocked = (listing.blockedRanges || []).some((range) =>
    rangesOverlap(
      booking.startDate,
      booking.endDate,
      new Date(range.startDate),
      new Date(range.endDate)
    )
  )
  if (blocked) {
    throw new ApiError(409, 'The listing owner has blocked these dates. Please try another period.')
  }


}
async function respondWithBooking(res, id, userId, status = 200) {
  const booking = await Booking.findById(id).populate(BOOKING_POPULATE);
  if (!booking) throw new ApiError(404, 'Booking request not found.');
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
  if (!mongoose.isValidObjectId(listingId)) throw new ApiError(404, 'Listing not found.');

  const listing = await Listing.findById(listingId);
  if (!listing) throw new ApiError(404, 'Listing not found.');
  if (listing.ownerId.equals(req.user._id)) {
    throw new ApiError(400, 'You cannot book your own listing.');
  }
  if (listing.status !== 'active' || listing.hidden) {
    throw new ApiError(409, 'This listing is not available for booking right now.');
  }

  const start = parseDateOnly(startDate);
  const end = parseDateOnly(endDate);
  if (!start || !end) throw new ApiError(400, 'Please select valid booking dates.');
  if (end < start) {
    throw new ApiError(400, 'Return date must be the same day or after the pickup date.');
  }
  if (start < startOfTodayUTC()) {
    throw new ApiError(400, 'Booking start date cannot be in the past.');
  }

  const availableFrom = new Date(listing.availability.from);
  const availableTo = new Date(listing.availability.to);
  if (start < availableFrom || end > availableTo) {
    throw new ApiError(409, 'Selected dates are outside the availability range of the listing.');
  }

  const blocked = (listing.blockedRanges || []).some((range) =>
    rangesOverlap(start, end, new Date(range.startDate), new Date(range.endDate))
  );
  if (blocked) {
    throw new ApiError(409, 'The listing owner has blocked these dates. Please try another period.');
  }

  const conflict = await Booking.findOne({
    listingId: listing._id,
    status: 'accepted',
    startDate: { $lte: end },
    endDate: { $gte: start },
  }).lean();
  if (conflict) {
    throw new ApiError(409, 'This listing is already booked for the selected dates. Please try another period.');
  }

  const duplicate = await Booking.exists({
    listingId: listing._id,
    renterId: req.user._id,
    status: 'pending',
    startDate: { $lte: end },
    endDate: { $gte: start },
  });
  if (duplicate) {
    throw new ApiError(409, 'You have a pending booking request for the selected dates.');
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
    title: 'New Booking Request',
    body: `${req.user.name} wants to book "${listing.title}" from ${startDate} to ${endDate}.`,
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
  if (!mongoose.isValidObjectId(id)) throw new ApiError(404, 'Booking request not found.');

  const initial = await Booking.findById(id).lean();
  if (!initial) throw new ApiError(404, 'Booking request not found.');
  if (!initial.ownerId.equals(req.user._id)) {
    throw new ApiError(403, 'Only the listing owner can respond to this request.');
  }

  let rejected = [];

  await withLock(`listing:${initial.listingId}`, async () => {
    const booking = await Booking.findById(id);
    if (!booking) throw new ApiError(404, 'Booking request not found.');
    if (!booking.ownerId.equals(req.user._id)) {
      throw new ApiError(403, 'Only the listing owner can respond to this request.');
    }
    if (booking.status !== 'pending') {
      throw new ApiError(409, 'This request has already been processed.');
    }

    const listing = await Listing.findById(booking.listingId).select(
      'title status hidden availability blockedRanges'
    );

    assertListingBookable(listing, booking);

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
        'There is another accepted booking for the same dates. Please reject this request instead.'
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

    const transition = await Booking.updateOne(
  { _id: booking._id, status: 'pending' },
  { $set: { status: 'accepted' } }
);

if (transition.modifiedCount !== 1) {
  throw new ApiError(409, 'This request has already been processed.');
}

    if (rejected.length) {
      await Booking.updateMany(
        { _id: { $in: rejected.map((row) => row._id) } },
        { $set: { status: 'rejected' } }
      );
    }
  });

  const listing = await Listing.findById(initial.listingId).select('title').lean();
  const title = listing?.title || 'Your Booking';
  const dateRange = `from ${shortDate(initial.startDate)} to ${shortDate(initial.endDate)}`;

  await createNotifications([
    {
      userId: initial.renterId,
      type: 'booking',
      title: 'Your Booking is Accepted',
      body: `The listing "${title}" is booked ${dateRange}. Please contact the owner to arrange the handover.`,
      link: '/dashboard?tab=active',
    },
    ...rejected.map((row) => ({
      userId: row.renterId,
      type: 'booking',
      title: 'Booking Request Rejected',
      body: `The listing "${title}" is booked by someone else for the same dates.`,
      link: '/dashboard?tab=requests',
    })),
  ]);

  await respondWithBooking(res, id, req.user._id);
});

export const rejectBooking = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) throw new ApiError(404, 'Booking request not found.');

  const booking = await Booking.findById(id).populate('listingId', 'title');
  if (!booking) throw new ApiError(404, 'Booking request not found.');
  if (!booking.ownerId.equals(req.user._id)) {
    throw new ApiError(403, 'Only the listing owner can respond to this request.');
  }
  if (booking.status !== 'pending') {
    throw new ApiError(409, 'This request has already been processed.');
  }

  booking.status = 'rejected';
  await booking.save();

  await createNotification({
    userId: booking.renterId,
    type: 'booking',
    title: 'Your Booking Request is Rejected',
    body: `The owner rejected your booking request for "${booking.listingId?.title || 'this listing'}".`,
    link: '/dashboard?tab=requests',
  });

  await respondWithBooking(res, id, req.user._id);
});

export const cancelBooking = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) throw new ApiError(404, 'Booking request not found.');

  const booking = await Booking.findById(id).populate('listingId', 'title');
  if (!booking) throw new ApiError(404, 'Booking request not found.');

  const isRenter = booking.renterId.equals(req.user._id);
  const isOwner = booking.ownerId.equals(req.user._id);
  if (!isRenter && !isOwner) {
    throw new ApiError(403, 'You are not a participant in this booking.');
  }
  if (!['pending', 'accepted'].includes(booking.status)) {
    throw new ApiError(409, 'This booking request has already been processed.');
  }

  booking.status = 'cancelled';
  await booking.save();

  await createNotification({
    userId: isRenter ? booking.ownerId : booking.renterId,
    type: 'booking',
    title: isRenter ? 'Booking Request Withdrawn' : 'Booking Cancelled',
    body: `The booking for "${booking.listingId?.title || 'this listing'}" (${shortDate(booking.startDate)} — ${shortDate(booking.endDate)}) has been cancelled.`,
    link: isRenter ? '/dashboard?tab=incoming' : '/dashboard?tab=requests',
  });

  await respondWithBooking(res, id, req.user._id);
});

export const toggleHandoverItem = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) throw new ApiError(404, 'Booking request not found.');

  const booking = await Booking.findById(id);
  if (!booking) throw new ApiError(404, 'Booking request not found.');

  const isOwner = booking.ownerId.equals(req.user._id);
  const isRenter = booking.renterId.equals(req.user._id);
  if (!isOwner && !isRenter) {
    throw new ApiError(403, 'You are not a participant in this booking.');
  }
  if (!['accepted', 'completed'].includes(booking.status)) {
    throw new ApiError(409, 'The handover checklist can only be modified for accepted bookings.');
  }

  const role = isOwner ? 'owner' : 'renter';
  const item = String(req.body.item || '');
  const allowed = HANDOVER_CHECKLISTS[role].some((entry) => entry.key === item);
  if (!allowed) throw new ApiError(400, 'Invalid handover item.');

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
  if (!mongoose.isValidObjectId(id)) throw new ApiError(404, 'Booking request not found.');

  const booking = await Booking.findById(id).populate('listingId', 'title');
  if (!booking) throw new ApiError(404, 'Booking request not found.');
  if (!booking.ownerId.equals(req.user._id)) {
    throw new ApiError(403, 'Only the listing owner can mark the booking as complete.');
  }
  if (booking.status !== 'accepted') {
    throw new ApiError(409, 'Only accepted bookings can be marked as complete.');
  }

  booking.status = 'completed';
  await booking.save();

  await createNotification({
    userId: booking.renterId,
    type: 'booking',
    title: 'Booking Completed',
    body: `The booking for "${booking.listingId?.title || 'your listing'}" has been marked as complete. Please leave a review for the host.`,
    link: '/dashboard?tab=requests',
  });

  await respondWithBooking(res, id, req.user._id);
});
