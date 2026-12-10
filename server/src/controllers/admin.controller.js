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
import {
  ADMIN_PERMISSION_KEYS,
  CATEGORIES,
  REPORT_STATUSES,
  defaultAdminPermissions,
} from '../constants.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { categoryKey } from '../utils/categories.js';
import { createNotification } from '../utils/notify.js';
import { sendEmail } from '../utils/mailer.js';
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
      providerId: email.providerId || '',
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

/* -------------------------------------------------------------------------- */
/* Admin management (owner only)                                              */
/* -------------------------------------------------------------------------- */

function serializeAdminRow(doc) {
  const grantedBy =
    doc.adminGrantedBy && typeof doc.adminGrantedBy === 'object' && doc.adminGrantedBy.name
      ? doc.adminGrantedBy
      : null;
  const raw = doc.adminPermissions?.toObject
    ? doc.adminPermissions.toObject()
    : doc.adminPermissions;
  return {
    id: String(doc._id ?? doc.id),
    name: doc.name,
    email: doc.email,
    avatar: doc.avatar || '',
    role: doc.role,
    permissions: { ...defaultAdminPermissions(), ...(raw || {}) },
    grantedAt: doc.adminGrantedAt || null,
    grantedBy: grantedBy ? { id: String(grantedBy._id), name: grantedBy.name } : null,
    createdAt: doc.createdAt,
  };
}

export const sendTestEmail = asyncHandler(async (req, res) => {
  const record = await sendEmail({
    to: req.user.email,
    userId: req.user._id,
    type: 'system',
    subject: 'HobbyShare test email',
    text: 'If you can read this, HobbyShare email delivery is configured correctly.',
    html: '<p>If you can read this, <strong>HobbyShare email delivery</strong> is configured correctly.</p>',
  });

  res.json({
    email: {
      to: req.user.email,
      status: record?.status || 'unknown',
      provider: record?.provider || '',
      error: record?.error || '',
    },
  });
});

export const listAdmins = asyncHandler(async (req, res) => {
  const admins = await User.find({ role: { $in: ['admin', 'owner'] } })
    .select('name email avatar role adminPermissions adminGrantedAt adminGrantedBy createdAt')
    .populate('adminGrantedBy', 'name')
    .sort({ role: -1, createdAt: 1 })
    .lean();

  res.json({ admins: admins.map(serializeAdminRow) });
});

export const addAdmin = asyncHandler(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const target = await User.findOne({ email });
  if (!target) {
    throw new ApiError(
      404,
      'No member uses that email address. Ask them to register a normal account first.'
    );
  }
  if (target.role === 'owner') {
    throw new ApiError(400, 'That account already owns this marketplace.');
  }
  if (String(target._id) === String(req.user._id)) {
    throw new ApiError(400, 'You already have full access.');
  }

  target.role = 'admin';
  target.adminPermissions = { ...defaultAdminPermissions(), ...(req.body.permissions || {}) };
  target.adminGrantedAt = new Date();
  target.adminGrantedBy = req.user._id;
  await target.save();

  await createNotification({
    userId: target._id,
    type: 'system',
    title: 'You now have admin access',
    body: 'The marketplace owner added you to the moderation team. Open the admin console to see your sections.',
    link: '/admin',
  }).catch(() => {});

  res.status(201).json({ admin: serializeAdminRow(target.toObject()) });
});

export const updateAdminPermissions = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) throw new ApiError(404, 'Admin not found.');

  const target = await User.findById(id);
  if (!target) throw new ApiError(404, 'Admin not found.');
  if (target.role === 'owner') {
    throw new ApiError(400, 'The owner account always has full access.');
  }
  if (target.role !== 'admin') throw new ApiError(400, 'That account is not an admin.');

  const current = target.adminPermissions?.toObject
    ? target.adminPermissions.toObject()
    : target.adminPermissions || {};
  const requested = req.body.permissions || {};
  const next = { ...defaultAdminPermissions(), ...current };
  for (const key of ADMIN_PERMISSION_KEYS) {
    if (typeof requested[key] === 'boolean') next[key] = requested[key];
  }
  target.adminPermissions = next;
  await target.save();

  res.json({ admin: serializeAdminRow(target.toObject()) });
});

export const removeAdmin = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) throw new ApiError(404, 'Admin not found.');

  const target = await User.findById(id);
  if (!target) throw new ApiError(404, 'Admin not found.');
  if (target.role === 'owner') {
    throw new ApiError(400, 'The owner account cannot be removed.');
  }
  if (target.role !== 'admin') throw new ApiError(400, 'That account is not an admin.');

  target.role = 'user';
  target.adminPermissions = defaultAdminPermissions();
  target.adminGrantedAt = null;
  target.adminGrantedBy = null;
  await target.save();

  await createNotification({
    userId: target._id,
    type: 'system',
    title: 'Your admin access was removed',
    body: 'You can keep using HobbyShare as a normal member.',
    link: '/explore',
  }).catch(() => {});

  res.json({ removed: true, userId: String(target._id) });
});
