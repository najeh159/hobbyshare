import mongoose from 'mongoose';
import { Booking, Listing, Review, User } from '../models/index.js';
import { findCountry, PUBLIC_LISTING_FILTER } from '../constants.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  serializeListing,
  serializePublicProfile,
  serializeReview,
  serializeSelf,
} from '../utils/serialize.js';
import { normalizePhone } from '../utils/phone.js';
import { getOwnerResponseStats } from '../utils/responseTime.js';

export const getProfile = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) throw new ApiError(404, 'البروفايل هذا ما لقيناهش.');

  const user = await User.findById(id);
  if (!user) throw new ApiError(404, 'البروفايل هذا ما لقيناهش.');

  const publicListings = { ...PUBLIC_LISTING_FILTER, ownerId: user._id };
  const [listings, reviews, listingCount, ratingStats, completedCount, response] = await Promise.all([
    Listing.find(publicListings).sort({ createdAt: -1 }).lean(),
    Review.find({ targetUserId: user._id })
      .sort({ createdAt: -1 })
      .limit(24)
      .populate('authorId', 'name avatar location')
      .lean(),
    Listing.countDocuments(publicListings),
    Review.aggregate([
      { $match: { targetUserId: user._id } },
      { $group: { _id: null, avg: { $avg: '$rating' }, count: { $sum: 1 } } },
    ]),
    Booking.countDocuments({ ownerId: user._id, status: 'completed' }),
    getOwnerResponseStats(user._id),
  ]);

  const stats = ratingStats[0] || { avg: 0, count: 0 };

  res.json({
    user: serializePublicProfile(user, {
      rating: stats.avg ? Math.round(stats.avg * 10) / 10 : 0,
      reviewCount: stats.count || 0,
      listingCount,
      completedRentals: completedCount,
      response,
    }),
    listings: listings.map(serializeListing),
    reviews: reviews.map(serializeReview),
  });
});

export const updateMe = asyncHandler(async (req, res) => {
  const updates = {};

  if (req.body.name !== undefined) updates.name = req.body.name;
  if (req.body.bio !== undefined) updates.bio = req.body.bio;

  if (req.body.location !== undefined) {
    const country = findCountry(req.body.location.countryCode);
    if (!country) throw new ApiError(400, 'اختار بلد مدعوم.');
    updates.location = {
      city: req.body.location.city,
      country: country.name,
      countryCode: country.code,
    };
  }

  if (req.body.phone !== undefined) {
    updates.phone = req.body.phone.trim() ? normalizePhone(req.body.phone) : '';
  }

  if (req.body.avatar !== undefined) {
    const avatar = req.body.avatar.trim();
    if (avatar && !avatar.startsWith('/uploads/') && !/^https?:\/\//.test(avatar)) {
      throw new ApiError(400, 'رابط الصورة الشخصية هذا ما صحيحش.');
    }
    updates.avatar = avatar;
  }

  if (req.body.preferredCurrency !== undefined) {
    updates.preferredCurrency = req.body.preferredCurrency;
  }

  if (req.body.emailNotifications !== undefined) {
    updates.emailNotifications = Boolean(req.body.emailNotifications);
  }

  const user = await User.findByIdAndUpdate(req.user._id, { $set: updates }, {
    new: true,
    runValidators: true,
  });

  res.json({ user: serializeSelf(user) });
});
