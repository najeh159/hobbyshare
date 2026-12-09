import mongoose from 'mongoose';
import {
  Booking,
  CategoryRequest,
  EmailMessage,
  Listing,
  Report,
  Review,
  User,
} from '../models/index.js';
import { CATEGORIES, REPORT_STATUSES } from '../constants.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { categoryKey } from '../utils/categories.js';
import { createNotification } from '../utils/notify.js';
import { serializeCategoryRequest, serializeReport } from '../utils/serialize.js';

async function buildTargetSnapshot(report) {
  if (report.targetType === 'listing') {
    const listing = await Listing.findById(report.targetId)
      .select('title images ownerId hidden status views')
      .populate('ownerId', 'name')
      .lean();
    if (!listing) return { missing: true, label: 'Listing removed' };
    return {
      label: listing.title,
      subtitle: `Owner: ${listing.ownerId?.name || 'Unknown'} · ${listing.views || 0} views`,
      image: listing.images?.[0] || '',
      href: `/item/${listing._id}`,
      hidden: Boolean(listing.hidden),
      status: listing.status,
    };
  }

  if (report.targetType === 'user') {
    const user = await User.findById(report.targetId)
      .select('name avatar email location createdAt')
      .lean();
    if (!user) return { missing: true, label: 'User removed' };
    return {
      label: user.name,
      subtitle: `${user.email} · ${user.location?.city || 'No city'}`,
      image: user.avatar || '',
      href: `/profile/${user._id}`,
    };
  }

  const review = await Review.findById(report.targetId)
    .populate('authorId', 'name')
    .populate('targetUserId', 'name')
    .lean();
  if (!review) return { missing: true, label: 'Review removed' };
  return {
    label: `Review by ${review.authorId?.name || 'unknown'} about ${review.targetUserId?.name || 'unknown'}`,
    subtitle: `★ ${review.rating} — ${review.comment.slice(0, 120)}`,
    href: `/profile/${review.targetUserId?._id}`,
  };
}

export const getAdminStats = asyncHandler(async (req, res) => {
  const weekAgo = new Date(Date.now() - 7 * 86400000);
  const [
    users,
    listings,
    activeListings,
    bookings,
    activeBookings,
    openReports,
    reviews,
    newUsers,
    newBookings,
    revenue,
    pendingCategoryRequests,
  ] = await Promise.all([
    User.countDocuments(),
    Listing.countDocuments(),
    Listing.countDocuments({ status: 'active', hidden: { $ne: true } }),
    Booking.countDocuments(),
    Booking.countDocuments({ status: 'accepted' }),
    Report.countDocuments({ status: 'open' }),
    Review.countDocuments(),
    User.countDocuments({ createdAt: { $gte: weekAgo } }),
    Booking.countDocuments({ createdAt: { $gte: weekAgo } }),
    Booking.aggregate([
      { $match: { status: 'completed' } },
      { $group: { _id: '$currency', total: { $sum: '$totalPrice' } } },
      { $sort: { total: -1 } },
      { $limit: 1 },
    ]),
    CategoryRequest.countDocuments({ status: 'pending' }),
  ]);

  res.json({
    stats: {
      users,
      listings,
      activeListings,
      bookings,
      activeBookings,
      openReports,
      reviews,
      newUsers,
      newBookings,
      topRevenue: revenue[0] || null,
      pendingCategoryRequests,
    },
  });
});

export const listReports = asyncHandler(async (req, res) => {
  const requested = String(req.query.status || 'open');
  const status =
    requested === 'all'
      ? 'all'
      : REPORT_STATUSES.includes(requested)
        ? requested
        : 'open';
  const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 40));

  const reports = await Report.find(status === 'all' ? {} : { status })
    .sort({ createdAt: -1 })
    .limit(limit)
    .populate('reporterId', 'name avatar location')
    .lean();

  const enriched = await Promise.all(
    reports.map(async (report) => ({
      ...serializeReport(report),
      target: await buildTargetSnapshot(report),
    }))
  );

  res.json({ reports: enriched });
});

export const updateReport = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) throw new ApiError(404, 'This report could not be found.');

  const report = await Report.findById(id);
  if (!report) throw new ApiError(404, 'This report could not be found.');

  const { status, note, action } = req.body;

  if (action === 'hide_listing') {
    if (report.targetType !== 'listing') {
      throw new ApiError(400, 'Only listing reports can hide a listing.');
    }
    const listing = await Listing.findById(report.targetId);
    if (!listing) throw new ApiError(404, 'This listing no longer exists.');
    listing.hidden = true;
    listing.hiddenReason = `Hidden after report: ${report.reason}`;
    await listing.save();
    await createNotification({
      userId: listing.ownerId,
      type: 'listing',
      title: 'Your listing was hidden',
      body: `“${listing.title}” was hidden after a moderation review. Reason: ${report.reason}.`,
      link: '/dashboard?tab=listings',
    });
  }

  if (action === 'restore_listing') {
    if (report.targetType !== 'listing') {
      throw new ApiError(400, 'Only listing reports can restore a listing.');
    }
    const listing = await Listing.findById(report.targetId);
    if (!listing) throw new ApiError(404, 'This listing no longer exists.');
    listing.hidden = false;
    listing.hiddenReason = '';
    await listing.save();
    await createNotification({
      userId: listing.ownerId,
      type: 'listing',
      title: 'Your listing is visible again',
      body: `“${listing.title}” was restored after a moderation review.`,
      link: `/item/${listing._id}`,
    });
  }

  if (action === 'remove_review') {
    if (report.targetType !== 'review') {
      throw new ApiError(400, 'Only review reports can remove a review.');
    }
    const review = await Review.findById(report.targetId);
    if (review) {
      await createNotification({
        userId: review.authorId,
        type: 'review',
        title: 'A review was removed',
        body: 'One of your reviews was removed after a moderation review.',
        link: '/dashboard',
      });
      await review.deleteOne();
    }
  }

  report.status = status;
  report.resolutionNote = note || '';
  report.resolvedBy = status === 'open' ? null : req.user._id;
  report.resolvedAt = status === 'open' ? null : new Date();
  await report.save();

  res.json({
    report: {
      ...serializeReport(report),
      target: await buildTargetSnapshot(report),
    },
  });
});

export const listUsers = asyncHandler(async (req, res) => {
  const search = String(req.query.q || '').trim().slice(0, 60);
  const query = search
    ? { $or: [{ name: new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') }, { email: new RegExp(search, 'i') }] }
    : {};

  const users = await User.find(query)
    .select('name email avatar role location createdAt')
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();

  const listingCounts = await Listing.aggregate([
    { $match: { ownerId: { $in: users.map((user) => user._id) } } },
    { $group: { _id: '$ownerId', count: { $sum: 1 } } },
  ]);
  const countByOwner = new Map(listingCounts.map((row) => [String(row._id), row.count]));

  res.json({
    users: users.map((user) => ({
      id: String(user._id),
      name: user.name,
      email: user.email,
      avatar: user.avatar || '',
      role: user.role,
      location: user.location || {},
      listingCount: countByOwner.get(String(user._id)) || 0,
      createdAt: user.createdAt,
    })),
  });
});

export const listEmails = asyncHandler(async (req, res) => {
  const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 50));
  const emails = await EmailMessage.find()
    .sort({ createdAt: -1 })
    .limit(limit)
    .populate('userId', 'name')
    .lean();

  res.json({
    emails: emails.map((email) => ({
      id: String(email._id),
      to: email.to,
      recipientName: email.userId?.name || '',
      subject: email.subject,
      type: email.type,
      status: email.status,
      provider: email.provider,
      error: email.error || '',
      createdAt: email.createdAt,
    })),
  });
});

export const listCategoryRequests = asyncHandler(async (req, res) => {
  const requested = String(req.query.status || 'pending');
  const status = ['pending', 'approved', 'rejected', 'all'].includes(requested)
    ? requested
    : 'pending';
  const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 50));

  const requests = await CategoryRequest.find(status === 'all' ? {} : { status })
    .sort({ createdAt: -1 })
    .limit(limit)
    .populate('requestedBy', 'name email avatar')
    .populate('reviewedBy', 'name')
    .lean();

  res.json({ requests: requests.map(serializeCategoryRequest) });
});

export const reviewCategoryRequest = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(404, 'This category request could not be found.');
  }

  const request = await CategoryRequest.findById(id);
  if (!request) throw new ApiError(404, 'This category request could not be found.');
  if (request.status !== 'pending') {
    throw new ApiError(409, 'This category request was already reviewed.');
  }

  const { status, note } = req.body;

  if (status === 'approved') {
    const key = categoryKey(request.name);
    const clashesWithBase = CATEGORIES.some((category) => categoryKey(category) === key);
    const clashesWithApproved = await CategoryRequest.exists({
      _id: { $ne: request._id },
      nameKey: key,
      status: 'approved',
    });
    if (clashesWithBase || clashesWithApproved) {
      throw new ApiError(409, 'This category is already available. Reject the request instead.');
    }
  }

  request.status = status;
  request.reviewedBy = req.user._id;
  request.reviewedAt = new Date();
  request.resolutionNote = note || '';
  await request.save();

  await createNotification({
    userId: request.requestedBy,
    type: 'system',
    title: status === 'approved' ? 'New category approved' : 'Category request declined',
    body:
      status === 'approved'
        ? `“${request.name}” is now available when you list gear.`
        : `Your request for “${request.name}” was declined${note ? `: ${note}` : '.'}`,
    link: '/create-listing',
  });

  res.json({ request: serializeCategoryRequest(request) });
});
