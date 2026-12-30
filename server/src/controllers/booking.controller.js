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
    throw new ApiError(404, 'الإعلان هذا ما لقيناهش.')
  }
  if (listing.status !== 'active' || listing.hidden) {
    throw new ApiError(409, 'الحاجة هذه ما تقبلش طلبات كراء توّا.')
  }
  if (
    booking.startDate < new Date(listing.availability.from) ||
    booking.endDate > new Date(listing.availability.to)
  ) {
    throw new ApiError(409, 'التواريخ هذه برّا مدة التوفر متاع صاحب الحاجة.')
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
    throw new ApiError(409, 'صاحب الحاجة سدّ التواريخ هذه. جرّب فترة أخرى.')
  }


}
async function respondWithBooking(res, id, userId, status = 200) {
  const booking = await Booking.findById(id).populate(BOOKING_POPULATE);
  if (!booking) throw new ApiError(404, 'طلب الكراء هذا ما لقيناهش.');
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
  if (!mongoose.isValidObjectId(listingId)) throw new ApiError(404, 'الإعلان هذا ما لقيناهش.');

  const listing = await Listing.findById(listingId);
  if (!listing) throw new ApiError(404, 'الإعلان هذا ما لقيناهش.');
  if (listing.ownerId.equals(req.user._id)) {
    throw new ApiError(400, 'ما تنجمش تكرّي إعلانك انت.');
  }
  if (listing.status !== 'active' || listing.hidden) {
    throw new ApiError(409, 'الحاجة هذه ما تقبلش طلبات كراء توّا.');
  }

  const start = parseDateOnly(startDate);
  const end = parseDateOnly(endDate);
  if (!start || !end) throw new ApiError(400, 'اختار تواريخ كراء صحيحة.');
  if (end < start) {
    throw new ApiError(400, 'تاريخ الرجوع لازم يكون نفس نهار الاستلام ولا بعد.');
  }
  if (start < startOfTodayUTC()) {
    throw new ApiError(400, 'تاريخ بداية الكراء ما ينجمش يكون فات.');
  }

  const availableFrom = new Date(listing.availability.from);
  const availableTo = new Date(listing.availability.to);
  if (start < availableFrom || end > availableTo) {
    throw new ApiError(409, 'التواريخ هذه برّا مدة التوفر متاع صاحب الحاجة.');
  }

  const blocked = (listing.blockedRanges || []).some((range) =>
    rangesOverlap(start, end, new Date(range.startDate), new Date(range.endDate))
  );
  if (blocked) {
    throw new ApiError(409, 'صاحب الحاجة سدّ التواريخ هذه. جرّب فترة أخرى.');
  }

  const conflict = await Booking.findOne({
    listingId: listing._id,
    status: 'accepted',
    startDate: { $lte: end },
    endDate: { $gte: start },
  }).lean();
  if (conflict) {
    throw new ApiError(409, 'الحاجة هذه مكرّاة للتواريخ هذه. جرّب فترة أخرى.');
  }

  const duplicate = await Booking.exists({
    listingId: listing._id,
    renterId: req.user._id,
    status: 'pending',
    startDate: { $lte: end },
    endDate: { $gte: start },
  });
  if (duplicate) {
    throw new ApiError(409, 'عندك طلب في الانتظار للتواريخ هذه للتوّ.');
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
    title: 'طلب كراء جديد',
    body: `${req.user.name} يحب يكرّي «${listing.title}» من ${startDate} إلى ${endDate}.`,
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
  if (!mongoose.isValidObjectId(id)) throw new ApiError(404, 'طلب الكراء هذا ما لقيناهش.');

  const initial = await Booking.findById(id).lean();
  if (!initial) throw new ApiError(404, 'طلب الكراء هذا ما لقيناهش.');
  if (!initial.ownerId.equals(req.user._id)) {
    throw new ApiError(403, 'غير صاحب الحاجة ينجم يردّ على الطلب هذا.');
  }

  let rejected = [];

  await withLock(`listing:${initial.listingId}`, async () => {
    const booking = await Booking.findById(id);
    if (!booking) throw new ApiError(404, 'طلب الكراء هذا ما لقيناهش.');
    if (!booking.ownerId.equals(req.user._id)) {
      throw new ApiError(403, 'غير صاحب الحاجة ينجم يردّ على الطلب هذا.');
    }
    if (booking.status !== 'pending') {
      throw new ApiError(409, 'الطلب هذا تعالج للتوّ.');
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
        'فمّا كراء آخر مقبول في نفس التواريخ. ارفض الطلب هذا بدلها.'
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
  throw new ApiError(409, 'الطلب هذا تعالج للتوّ.');
}

    if (rejected.length) {
      await Booking.updateMany(
        { _id: { $in: rejected.map((row) => row._id) } },
        { $set: { status: 'rejected' } }
      );
    }
  });

  const listing = await Listing.findById(initial.listingId).select('title').lean();
  const title = listing?.title || 'الكراء متاعك';
  const dateRange = `من ${shortDate(initial.startDate)} إلى ${shortDate(initial.endDate)}`;

  await createNotifications([
    {
      userId: initial.renterId,
      type: 'booking',
      title: 'الكراء متاعك تقبل',
      body: `«${title}» تأكّد ${dateRange}. كلّم صاحب الحاجة باش ترتّبو التسليم.`,
      link: '/dashboard?tab=active',
    },
    ...rejected.map((row) => ({
      userId: row.renterId,
      type: 'booking',
      title: 'طلب ترفض',
      body: `«${title}» تكرّى من حد آخر في نفس التواريخ.`,
      link: '/dashboard?tab=requests',
    })),
  ]);

  await respondWithBooking(res, id, req.user._id);
});

export const rejectBooking = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) throw new ApiError(404, 'طلب الكراء هذا ما لقيناهش.');

  const booking = await Booking.findById(id).populate('listingId', 'title');
  if (!booking) throw new ApiError(404, 'طلب الكراء هذا ما لقيناهش.');
  if (!booking.ownerId.equals(req.user._id)) {
    throw new ApiError(403, 'غير صاحب الحاجة ينجم يردّ على الطلب هذا.');
  }
  if (booking.status !== 'pending') {
    throw new ApiError(409, 'الطلب هذا تعالج للتوّ.');
  }

  booking.status = 'rejected';
  await booking.save();

  await createNotification({
    userId: booking.renterId,
    type: 'booking',
    title: 'طلبك ترفض',
    body: `صاحب الحاجة رفض «${booking.listingId?.title || 'الكراء هذا'}» للتواريخ اللي طلبتها.`,
    link: '/dashboard?tab=requests',
  });

  await respondWithBooking(res, id, req.user._id);
});

export const cancelBooking = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) throw new ApiError(404, 'طلب الكراء هذا ما لقيناهش.');

  const booking = await Booking.findById(id).populate('listingId', 'title');
  if (!booking) throw new ApiError(404, 'طلب الكراء هذا ما لقيناهش.');

  const isRenter = booking.renterId.equals(req.user._id);
  const isOwner = booking.ownerId.equals(req.user._id);
  if (!isRenter && !isOwner) {
    throw new ApiError(403, 'ما تنجمش تلغي الكراء هذا.');
  }
  if (!['pending', 'accepted'].includes(booking.status)) {
    throw new ApiError(409, 'الكراء هذا تعالج للتوّ.');
  }

  booking.status = 'cancelled';
  await booking.save();

  await createNotification({
    userId: isRenter ? booking.ownerId : booking.renterId,
    type: 'booking',
    title: isRenter ? 'طلب كراء تنسحب' : 'صاحب الحاجة لغى كراء',
    body: `«${booking.listingId?.title || 'كراء'}» (${shortDate(booking.startDate)} — ${shortDate(booking.endDate)}) تلغى.`,
    link: isRenter ? '/dashboard?tab=incoming' : '/dashboard?tab=requests',
  });

  await respondWithBooking(res, id, req.user._id);
});

export const toggleHandoverItem = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) throw new ApiError(404, 'طلب الكراء هذا ما لقيناهش.');

  const booking = await Booking.findById(id);
  if (!booking) throw new ApiError(404, 'طلب الكراء هذا ما لقيناهش.');

  const isOwner = booking.ownerId.equals(req.user._id);
  const isRenter = booking.renterId.equals(req.user._id);
  if (!isOwner && !isRenter) {
    throw new ApiError(403, 'انت ماشي طرف في الكراء هذا.');
  }
  if (!['accepted', 'completed'].includes(booking.status)) {
    throw new ApiError(409, 'لائحة التسليم تتحلّ كي يتقبل الكراء.');
  }

  const role = isOwner ? 'owner' : 'renter';
  const item = String(req.body.item || '');
  const allowed = HANDOVER_CHECKLISTS[role].some((entry) => entry.key === item);
  if (!allowed) throw new ApiError(400, 'العنصر هذا في اللائحة ما صحيحش.');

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
  if (!mongoose.isValidObjectId(id)) throw new ApiError(404, 'طلب الكراء هذا ما لقيناهش.');

  const booking = await Booking.findById(id).populate('listingId', 'title');
  if (!booking) throw new ApiError(404, 'طلب الكراء هذا ما لقيناهش.');
  if (!booking.ownerId.equals(req.user._id)) {
    throw new ApiError(403, 'غير صاحب الحاجة ينجم يعلّم الكراء كمكمّل.');
  }
  if (booking.status !== 'accepted') {
    throw new ApiError(409, 'غير الكراءات المقبولة تنجم تتعلّم كمكمّلة.');
  }

  booking.status = 'completed';
  await booking.save();

  await createNotification({
    userId: booking.renterId,
    type: 'booking',
    title: 'الكراء كمّل',
    body: `«${booking.listingId?.title || 'الكراء متاعك'}» تعلّم كمكمّل. خلّي تقييم لصاحب الحاجة.`,
    link: '/dashboard?tab=requests',
  });

  await respondWithBooking(res, id, req.user._id);
});
