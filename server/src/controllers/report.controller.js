import mongoose from 'mongoose';
import { Listing, Report, Review, User } from '../models/index.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { createNotifications } from '../utils/notify.js';

async function assertTargetExists(targetType, targetId) {
  if (!mongoose.isValidObjectId(targetId)) {
    throw new ApiError(404, 'الحاجة المبلّغ عليها ما لقيناهاش.');
  }

  if (targetType === 'listing') {
    const listing = await Listing.findById(targetId).select('ownerId title');
    if (!listing) throw new ApiError(404, 'الإعلان هذا ما لقيناهش.');
    return listing;
  }
  if (targetType === 'user') {
    const user = await User.findById(targetId).select('name');
    if (!user) throw new ApiError(404, 'البروفايل هذا ما لقيناهش.');
    return user;
  }
  const review = await Review.findById(targetId).select('authorId targetUserId');
  if (!review) throw new ApiError(404, 'التقييم هذا ما لقيناهش.');
  return review;
}

export const createReport = asyncHandler(async (req, res) => {
  const { targetType, targetId, reason, details } = req.body;
  const target = await assertTargetExists(targetType, targetId);

  if (targetType === 'user' && target._id.equals(req.user._id)) {
    throw new ApiError(400, 'ما تنجمش تبلّغ على بروفايلك انت.');
  }
  if (targetType === 'listing' && target.ownerId?.equals(req.user._id)) {
    throw new ApiError(400, 'ما تنجمش تبلّغ على إعلانك انت.');
  }

  const existing = await Report.findOne({
    reporterId: req.user._id,
    targetType,
    targetId,
    status: 'open',
  });
  if (existing) {
    throw new ApiError(409, 'عندك بلاغ مفتوح على هذا للتوّ. الفريق يراجع فيه.');
  }

  const report = await Report.create({
    reporterId: req.user._id,
    targetType,
    targetId,
    reason,
    details,
  });

  const admins = await User.find({ role: { $in: ['admin', 'owner'] } })
    .select('_id')
    .lean();
  await createNotifications(
    admins.map((admin) => ({
      userId: admin._id,
      type: 'system',
      title: 'بلاغ جديد على محتوى',
      body: `${reason} — بلّغ عليه ${req.user.name}.`,
      link: '/admin',
    }))
  );

  res.status(201).json({ report: { id: String(report._id), status: report.status } });
});

export const listMyReports = asyncHandler(async (req, res) => {
  const reports = await Report.find({ reporterId: req.user._id })
    .sort({ createdAt: -1 })
    .limit(30)
    .lean();
  res.json({
    reports: reports.map((report) => ({
      id: String(report._id),
      targetType: report.targetType,
      reason: report.reason,
      status: report.status,
      createdAt: report.createdAt,
    })),
  });
});
