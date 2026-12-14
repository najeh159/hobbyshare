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
    if (!listing) return { missing: true, label: 'الإعلان تحيّد' };
    return {
      label: listing.title,
      subtitle: `صاحب الإعلان: ${listing.ownerId?.name || 'ما نعرفوش'} · ${listing.views || 0} مشاهدة`,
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
    if (!user) return { missing: true, label: 'العضو تحيّد' };
    return {
      label: user.name,
      subtitle: `${user.email} · ${user.location?.city || 'بلا مدينة'}`,
      image: user.avatar || '',
      href: `/profile/${user._id}`,
    };
  }

  const review = await Review.findById(report.targetId)
    .populate('authorId', 'name')
    .populate('targetUserId', 'name')
    .lean();
  if (!review) return { missing: true, label: 'التقييم تحيّد' };
  return {
    label: `تقييم من ${review.authorId?.name || 'مجهول'} على ${review.targetUserId?.name || 'مجهول'}`,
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
  if (!mongoose.isValidObjectId(id)) throw new ApiError(404, 'البلاغ هذا ما لقيناهش.');

  const report = await Report.findById(id);
  if (!report) throw new ApiError(404, 'البلاغ هذا ما لقيناهش.');

  const { status, note, action } = req.body;

  if (action === 'hide_listing') {
    if (report.targetType !== 'listing') {
      throw new ApiError(400, 'غير بلاغات الإعلانات تنجم تخبّي إعلان.');
    }
    const listing = await Listing.findById(report.targetId);
    if (!listing) throw new ApiError(404, 'الإعلان هذا ما عادش موجود.');
    listing.hidden = true;
    listing.hiddenReason = `تخبّى بعد بلاغ: ${report.reason}`;
    await listing.save();
    await createNotification({
      userId: listing.ownerId,
      type: 'listing',
      title: 'إعلانك تخبّى',
      body: `«${listing.title}» تخبّى بعد مراجعة. السبب: ${report.reason}.`,
      link: '/dashboard?tab=listings',
    });
  }

  if (action === 'restore_listing') {
    if (report.targetType !== 'listing') {
      throw new ApiError(400, 'غير بلاغات الإعلانات تنجم ترجّع إعلان.');
    }
    const listing = await Listing.findById(report.targetId);
    if (!listing) throw new ApiError(404, 'الإعلان هذا ما عادش موجود.');
    listing.hidden = false;
    listing.hiddenReason = '';
    await listing.save();
    await createNotification({
      userId: listing.ownerId,
      type: 'listing',
      title: 'إعلانك ولّا باين من جديد',
      body: `«${listing.title}» رجع ظاهر بعد مراجعة.`,
      link: `/item/${listing._id}`,
    });
  }

  if (action === 'remove_review') {
    if (report.targetType !== 'review') {
      throw new ApiError(400, 'غير بلاغات التقييمات تنجم تحيّد تقييم.');
    }
    const review = await Review.findById(report.targetId);
    if (review) {
      await createNotification({
        userId: review.authorId,
        type: 'review',
        title: 'تقييم تحيّد',
        body: 'تقييم من تقييماتك تحيّد بعد مراجعة.',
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
    throw new ApiError(404, 'طلب النوع هذا ما لقيناهش.');
  }

  const request = await CategoryRequest.findById(id);
  if (!request) throw new ApiError(404, 'طلب النوع هذا ما لقيناهش.');
  if (request.status !== 'pending') {
    throw new ApiError(409, 'طلب النوع هذا تراجع للتوّ.');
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
      throw new ApiError(409, 'النوع هذا متوفر للتوّ. ارفض الطلب بدلها.');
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
    title: status === 'approved' ? 'نوع جديد تقبل' : 'طلب نوع ترفض',
    body:
      status === 'approved'
        ? `«${request.name}» ولّا متوفر كي تسجّل حاجة.`
        : `طلبك على «${request.name}» ترفض${note ? `: ${note}` : '.'}`,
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
    subject: 'إيميل تجربة من HobbyShare',
    text: 'إذا قريت هذا، إرسال إيميلات HobbyShare مضبوط.',
    html: '<p dir="rtl">إذا قريت هذا، <strong>إرسال إيميلات HobbyShare</strong> مضبوط.</p>',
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
      'ما فمّاش عضو بالإيميل هذا. اطلبو يسجّل حساب عادي قبل.'
    );
  }
  if (target.role === 'owner') {
    throw new ApiError(400, 'الحساب هذا صاحب السوق للتوّ.');
  }
  if (String(target._id) === String(req.user._id)) {
    throw new ApiError(400, 'عندك كامل الصلاحيات للتوّ.');
  }

  target.role = 'admin';
  target.adminPermissions = { ...defaultAdminPermissions(), ...(req.body.permissions || {}) };
  target.adminGrantedAt = new Date();
  target.adminGrantedBy = req.user._id;
  await target.save();

  await createNotification({
    userId: target._id,
    type: 'system',
    title: 'ولّيت عندك صلاحيات إدارة',
    body: 'صاحب السوق زادك في فريق المراجعة. افتح لوحة الإدارة باش تشوف الأقسام متاعك.',
    link: '/admin',
  }).catch(() => {});

  res.status(201).json({ admin: serializeAdminRow(target.toObject()) });
});

export const updateAdminPermissions = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) throw new ApiError(404, 'المشرف ما لقيناهش.');

  const target = await User.findById(id);
  if (!target) throw new ApiError(404, 'المشرف ما لقيناهش.');
  if (target.role === 'owner') {
    throw new ApiError(400, 'حساب صاحب السوق عندو دايما كامل الصلاحيات.');
  }
  if (target.role !== 'admin') throw new ApiError(400, 'الحساب هذا ماشي مشرف.');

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
  if (!mongoose.isValidObjectId(id)) throw new ApiError(404, 'المشرف ما لقيناهش.');

  const target = await User.findById(id);
  if (!target) throw new ApiError(404, 'المشرف ما لقيناهش.');
  if (target.role === 'owner') {
    throw new ApiError(400, 'حساب صاحب السوق ما ينجمش يتحيّد.');
  }
  if (target.role !== 'admin') throw new ApiError(400, 'الحساب هذا ماشي مشرف.');

  target.role = 'user';
  target.adminPermissions = defaultAdminPermissions();
  target.adminGrantedAt = null;
  target.adminGrantedBy = null;
  await target.save();

  await createNotification({
    userId: target._id,
    type: 'system',
    title: 'صلاحيات الإدارة تنحّت من عندك',
    body: 'تنجم تكمّل استعمال HobbyShare كعضو عادي.',
    link: '/explore',
  }).catch(() => {});

  res.json({ removed: true, userId: String(target._id) });
});
