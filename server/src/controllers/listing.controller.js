import mongoose from 'mongoose';
import { Booking, Listing, Review } from '../models/index.js';
import {
  CATEGORIES,
  COUNTRIES,
  CURRENCIES,
  CURRENCY_CODES,
  findCountry,
  isValidCurrency,
} from '../constants.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { daysInclusive, parseDateOnly, startOfTodayUTC } from '../utils/dates.js';
import { serializeListing } from '../utils/serialize.js';

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function parseAvailability(input) {
  const from = parseDateOnly(input?.from);
  const to = parseDateOnly(input?.to);
  if (!from || !to) {
    throw new ApiError(400, 'Choose a valid availability window.', [
      { path: 'availability', message: 'Choose a valid availability window.' },
    ]);
  }
  if (to < from) {
    throw new ApiError(400, 'The availability end date must be after the start date.', [
      { path: 'availability.to', message: 'End date must be after the start date.' },
    ]);
  }
  if (to < startOfTodayUTC()) {
    throw new ApiError(400, 'The availability window must end today or later.', [
      { path: 'availability.to', message: 'Choose a date in the future.' },
    ]);
  }
  return { from, to };
}

function resolveLocation(input) {
  const country = findCountry(input?.countryCode);
  if (!country) {
    throw new ApiError(400, 'Choose a supported country.', [
      { path: 'location.countryCode', message: 'Choose a supported country.' },
    ]);
  }
  return { city: input.city, country: country.name, countryCode: country.code };
}

export const listListings = asyncHandler(async (req, res) => {
  const displayCurrency = isValidCurrency(req.query.currency) ? req.query.currency : 'EUR';
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const limit = Math.min(24, Math.max(1, Number.parseInt(req.query.limit, 10) || 9));
  const sort = ['newest', 'price_asc', 'price_desc'].includes(req.query.sort)
    ? req.query.sort
    : 'newest';

  const match = {};
  if (req.query.category && CATEGORIES.includes(req.query.category)) {
    match.category = req.query.category;
  }
  if (req.query.country && findCountry(req.query.country)) {
    match['location.countryCode'] = String(req.query.country).toUpperCase();
  }
  if (req.query.city) {
    match['location.city'] = new RegExp(escapeRegex(req.query.city).slice(0, 60), 'i');
  }
  if (req.query.featured === 'true') match.featured = true;
  if (req.query.q) {
    const rx = new RegExp(escapeRegex(req.query.q).slice(0, 80), 'i');
    match.$or = [{ title: rx }, { description: rx }];
  }

  const displayRate = CURRENCIES[displayCurrency].rate;
  const branches = CURRENCY_CODES.map((code) => ({
    case: { $eq: ['$currency', code] },
    then: {
      $round: [{ $multiply: ['$dailyPrice', displayRate / CURRENCIES[code].rate] }, 2],
    },
  }));

  const pipeline = [
    { $match: match },
    {
      $addFields: {
        displayPrice: { $switch: { branches, default: '$dailyPrice' } },
      },
    },
  ];

  const priceMatch = {};
  const minPrice = Number.parseFloat(req.query.minPrice);
  const maxPrice = Number.parseFloat(req.query.maxPrice);
  if (Number.isFinite(minPrice) && minPrice >= 0) priceMatch.$gte = minPrice;
  if (Number.isFinite(maxPrice) && maxPrice >= 0) priceMatch.$lte = maxPrice;
  if (Object.keys(priceMatch).length) pipeline.push({ $match: { displayPrice: priceMatch } });

  const sortSpec =
    sort === 'price_asc'
      ? { displayPrice: 1, createdAt: -1 }
      : sort === 'price_desc'
        ? { displayPrice: -1, createdAt: -1 }
        : { createdAt: -1, _id: -1 };

  pipeline.push({
    $facet: {
      items: [
        { $sort: sortSpec },
        { $skip: (page - 1) * limit },
        { $limit: limit },
        {
          $lookup: {
            from: 'users',
            let: { ownerId: '$ownerId' },
            pipeline: [
              { $match: { $expr: { $eq: ['$_id', '$$ownerId'] } } },
              { $project: { name: 1, avatar: 1, location: 1 } },
            ],
            as: 'ownerDoc',
          },
        },
        { $addFields: { owner: { $arrayElemAt: ['$ownerDoc', 0] } } },
        { $project: { ownerDoc: 0 } },
      ],
      meta: [{ $count: 'total' }],
    },
  });

  const [result] = await Listing.aggregate(pipeline);
  const total = result?.meta?.[0]?.total || 0;

  res.json({
    listings: (result?.items || []).map(serializeListing),
    total,
    page,
    pages: Math.ceil(total / limit),
    limit,
    displayCurrency,
  });
});

export const getMyListings = asyncHandler(async (req, res) => {
  const listings = await Listing.find({ ownerId: req.user._id }).sort({ createdAt: -1 }).lean();
  res.json({ listings: listings.map(serializeListing) });
});

export const getListing = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) throw new ApiError(404, 'This listing could not be found.');

  const listing = await Listing.findById(id).lean();
  if (!listing) throw new ApiError(404, 'This listing could not be found.');

  const today = startOfTodayUTC();
  const [owner, ratingStats, bookedRanges] = await Promise.all([
    mongoose.model('User').findById(listing.ownerId).select('name avatar bio location createdAt').lean(),
    Review.aggregate([
      { $match: { targetUserId: listing.ownerId } },
      { $group: { _id: null, avg: { $avg: '$rating' }, count: { $sum: 1 } } },
    ]),
    Booking.find({
      listingId: listing._id,
      status: 'accepted',
      endDate: { $gte: today },
    })
      .select('startDate endDate')
      .sort('startDate')
      .lean(),
  ]);

  if (!owner) throw new ApiError(404, 'The owner of this listing could not be found.');
  const stats = ratingStats[0] || { avg: 0, count: 0 };

  res.json({
    listing: serializeListing({ ...listing, owner }),
    ownerStats: {
      rating: stats.avg ? Math.round(stats.avg * 10) / 10 : 0,
      reviewCount: stats.count || 0,
      memberSince: owner.createdAt,
      bio: owner.bio || '',
    },
    bookedRanges: bookedRanges.map((b) => ({
      startDate: b.startDate.toISOString().slice(0, 10),
      endDate: b.endDate.toISOString().slice(0, 10),
    })),
  });
});

export const createListing = asyncHandler(async (req, res) => {
  const data = req.body;
  const availability = parseAvailability(data.availability);
  const location = resolveLocation(data.location);

  const listing = await Listing.create({
    ownerId: req.user._id,
    title: data.title,
    description: data.description,
    category: data.category,
    dailyPrice: data.dailyPrice,
    currency: data.currency,
    images: data.images,
    location,
    condition: data.condition,
    availability,
  });

  res.status(201).json({
    listing: serializeListing({ ...listing.toObject(), owner: req.user }),
  });
});

export const updateListing = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) throw new ApiError(404, 'This listing could not be found.');

  const listing = await Listing.findById(id);
  if (!listing) throw new ApiError(404, 'This listing could not be found.');
  if (!listing.ownerId.equals(req.user._id)) {
    throw new ApiError(403, 'You can only edit your own listings.');
  }

  const data = req.body;
  const patch = {};

  for (const field of ['title', 'description', 'category', 'dailyPrice', 'currency', 'condition', 'images']) {
    if (data[field] !== undefined) patch[field] = data[field];
  }

  if (data.location !== undefined) patch.location = resolveLocation(data.location);

  if (data.availability !== undefined) {
    const availability = parseAvailability(data.availability);
    const conflicting = await Booking.exists({
      listingId: listing._id,
      status: 'accepted',
      $or: [{ startDate: { $lt: availability.from } }, { endDate: { $gt: availability.to } }],
    });
    if (conflicting) {
      throw new ApiError(409, 'You already have accepted rentals outside this availability window.');
    }
    patch.availability = availability;
  }

  if (!Object.keys(patch).length) throw new ApiError(400, 'There were no changes to save.');

  listing.set(patch);
  await listing.save();

  res.json({ listing: serializeListing({ ...listing.toObject(), owner: req.user }) });
});

export const deleteListing = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) throw new ApiError(404, 'This listing could not be found.');

  const listing = await Listing.findById(id);
  if (!listing) throw new ApiError(404, 'This listing could not be found.');
  if (!listing.ownerId.equals(req.user._id)) {
    throw new ApiError(403, 'You can only delete your own listings.');
  }

  const blocking = await Booking.exists({
    listingId: listing._id,
    status: { $in: ['pending', 'accepted'] },
  });
  if (blocking) {
    throw new ApiError(
      409,
      'This item has pending or active rentals. Resolve those requests before deleting it.'
    );
  }

  await listing.deleteOne();
  res.json({ message: 'Listing deleted.' });
});

/** Kept for future country-aware category shortcuts. */
export const getCountries = asyncHandler(async (req, res) => {
  res.json({ countries: COUNTRIES });
});

export { daysInclusive };
