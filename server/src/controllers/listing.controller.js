import mongoose from 'mongoose';
import { Booking, Favorite, Listing, Review, User } from '../models/index.js';
import {
  COUNTRIES,
  CURRENCIES,
  CURRENCY_CODES,
  findCountry,
  isValidCurrency,
} from '../constants.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { findAvailableCategory } from '../utils/categories.js';
import { daysInclusive, parseDateOnly, startOfTodayUTC } from '../utils/dates.js';
import { createNotification } from '../utils/notify.js';
import { serializeListing } from '../utils/serialize.js';
import { geocodeLocation } from '../utils/geocode.js';
import { getOwnerResponseStats } from '../utils/responseTime.js';

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Parse `?bbox=south,west,north,east`. Returns null for anything malformed so a
 * broken map request degrades to an unfiltered search instead of a 500.
 */
function parseBbox(value) {
  if (typeof value !== 'string') return null;
  const parts = value.split(',').map((part) => Number(part.trim()));
  if (parts.length !== 4 || parts.some((part) => !Number.isFinite(part))) return null;
  const [south, west, north, east] = parts;
  if (Math.abs(south) > 90 || Math.abs(north) > 90) return null;
  if (Math.abs(west) > 180 || Math.abs(east) > 180) return null;
  if (north <= south || east <= west) return null;
  return { south, west, north, east };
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

function parseBlockedRanges(input) {
  if (!Array.isArray(input)) {
    throw new ApiError(400, 'Choose the dates you want to block.');
  }
  if (input.length > 60) {
    throw new ApiError(400, 'You can block up to 60 date ranges at a time.');
  }

  const ranges = input.map((range) => {
    const startDate = parseDateOnly(range?.startDate);
    const endDate = parseDateOnly(range?.endDate);
    if (!startDate || !endDate) {
      throw new ApiError(400, 'Blocked dates must use the YYYY-MM-DD format.');
    }
    if (endDate < startDate) {
      throw new ApiError(400, 'A blocked range cannot end before it starts.');
    }
    return {
      startDate,
      endDate,
      note: String(range?.note || '').trim().slice(0, 120),
    };
  });

  const sorted = [...ranges].sort((a, b) => a.startDate - b.startDate);
  for (let i = 1; i < sorted.length; i += 1) {
    if (sorted[i].startDate <= sorted[i - 1].endDate) {
      throw new ApiError(400, 'Blocked date ranges cannot overlap each other.');
    }
  }

  return ranges;
}

async function resolveLocation(input) {
  const country = findCountry(input?.countryCode);
  if (!country) {
    throw new ApiError(400, 'Choose a supported country.', [
      { path: 'location.countryCode', message: 'Choose a supported country.' },
    ]);
  }
  const coordinates = await geocodeLocation(input.city, country.code, country.name);
  return {
    city: input.city,
    country: country.name,
    countryCode: country.code,
    coordinates: coordinates
      ? { lat: coordinates.lat, lng: coordinates.lng }
      : { lat: null, lng: null },
  };
}

async function favoriteMeta(listingIds, userId) {
  if (!listingIds.length) return { counts: new Map(), mine: new Set() };
  const [counts, mine] = await Promise.all([
    Favorite.aggregate([
      { $match: { listingId: { $in: listingIds } } },
      { $group: { _id: '$listingId', count: { $sum: 1 } } },
    ]),
    userId
      ? Favorite.find({ userId, listingId: { $in: listingIds } }).select('listingId').lean()
      : Promise.resolve([]),
  ]);
  return {
    counts: new Map(counts.map((row) => [String(row._id), row.count])),
    mine: new Set(mine.map((row) => String(row.listingId))),
  };
}

function hasCoordinates(item) {
  const { lat, lng } = item.location?.coordinates || {};
  return typeof lat === 'number' && Number.isFinite(lat) && typeof lng === 'number' && Number.isFinite(lng);
}

/**
 * Map search needs coordinates. Existing listings may predate geocoding, so
 * resolve at most a handful of unique cities on demand and persist the result.
 */
async function attachMapCoordinates(items) {
  const missing = items.filter((item) => !hasCoordinates(item));
  if (!missing.length) return;

  const cities = new Map();
  for (const item of missing) {
    if (!item.location?.city || !item.location?.countryCode) continue;
    const key = `${item.location.city.toLowerCase()}|${item.location.countryCode}`;
    if (!cities.has(key)) {
      cities.set(key, {
        city: item.location.city,
        countryCode: item.location.countryCode,
        country: item.location.country,
      });
    }
  }

  const places = [...cities.values()].slice(0, 4);
  for (const place of places) {
    const coordinates = await geocodeLocation(place.city, place.countryCode, place.country);
    if (!coordinates) continue;

    items.forEach((item) => {
      if (
        item.location?.city?.toLowerCase() === place.city.toLowerCase() &&
        item.location?.countryCode === place.countryCode
      ) {
        item.location.coordinates = { lat: coordinates.lat, lng: coordinates.lng };
      }
    });

    await Listing.updateMany(
      {
        'location.city': place.city,
        'location.countryCode': place.countryCode,
        $or: [
          { 'location.coordinates.lat': null },
          { 'location.coordinates.lat': { $exists: false } },
        ],
      },
      { $set: { 'location.coordinates': { lat: coordinates.lat, lng: coordinates.lng } } }
    ).catch(() => {});
  }
}

export const listListings = asyncHandler(async (req, res) => {
  const displayCurrency = isValidCurrency(req.query.currency) ? req.query.currency : 'TND';
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const isMap = req.query.map === 'true';
  const maxLimit = isMap ? 200 : 24;
  const limit = Math.min(maxLimit, Math.max(1, Number.parseInt(req.query.limit, 10) || 9));
  const sort = ['newest', 'price_asc', 'price_desc', 'popular'].includes(req.query.sort)
    ? req.query.sort
    : 'newest';

  const match = { status: 'active', hidden: { $ne: true } };
  if (req.query.category) {
    const category = await findAvailableCategory(req.query.category);
    if (category) match.category = category;
  }
  if (req.query.country && findCountry(req.query.country)) {
    match['location.countryCode'] = String(req.query.country).toUpperCase();
  }
  if (req.query.city) {
    match['location.city'] = new RegExp(escapeRegex(req.query.city).slice(0, 60), 'i');
  }
  // “Search this area”: keep only listings whose city coordinates fall inside
  // the visible map rectangle. Listings without coordinates drop out, which is
  // honest — the map cannot show them either.
  const bbox = parseBbox(req.query.bbox);
  if (bbox) {
    match['location.coordinates.lat'] = { $gte: bbox.south, $lte: bbox.north };
    match['location.coordinates.lng'] = { $gte: bbox.west, $lte: bbox.east };
  }
  if (req.query.featured === 'true') match.featured = true;
  if (req.query.q) {
    const rx = new RegExp(escapeRegex(req.query.q).slice(0, 80), 'i');
    match.$or = [{ title: rx }, { description: rx }];
  }

  // Optional availability window: only show gear that is free for every requested day.
  let fromDate = null;
  let toDate = null;
  if (req.query.from || req.query.to) {
    fromDate = parseDateOnly(req.query.from || req.query.to);
    toDate = parseDateOnly(req.query.to || req.query.from);
    if (!fromDate || !toDate) {
      throw new ApiError(400, 'Choose a valid date range.', [
        { path: 'dates', message: 'Choose a valid date range.' },
      ]);
    }
    if (toDate < fromDate) {
      throw new ApiError(400, 'The end date must be on or after the start date.', [
        { path: 'dates', message: 'The end date must be on or after the start date.' },
      ]);
    }
    if (toDate < startOfTodayUTC()) {
      throw new ApiError(400, 'Choose a date range from today onwards.', [
        { path: 'dates', message: 'Choose a date range from today onwards.' },
      ]);
    }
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

  if (fromDate && toDate) {
    pipeline.push({
      $match: {
        'availability.from': { $lte: fromDate },
        'availability.to': { $gte: toDate },
        $expr: {
          $eq: [
            {
              $size: {
                $filter: {
                  input: { $ifNull: ['$blockedRanges', []] },
                  as: 'range',
                  cond: {
                    $and: [
                      { $lte: ['$$range.startDate', toDate] },
                      { $gte: ['$$range.endDate', fromDate] },
                    ],
                  },
                },
              },
            },
            0,
          ],
        },
      },
    });

    pipeline.push({
      $lookup: {
        from: 'bookings',
        let: { listingId: '$_id' },
        pipeline: [
          {
            $match: {
              $expr: {
                $and: [
                  { $eq: ['$listingId', '$$listingId'] },
                  { $eq: ['$status', 'accepted'] },
                  { $lte: ['$startDate', toDate] },
                  { $gte: ['$endDate', fromDate] },
                ],
              },
            },
          },
          { $limit: 1 },
        ],
        as: 'dateConflicts',
      },
    });
    pipeline.push({ $match: { dateConflicts: { $size: 0 } } });
  }

  const sortSpec =
    sort === 'price_asc'
      ? { displayPrice: 1, createdAt: -1 }
      : sort === 'price_desc'
        ? { displayPrice: -1, createdAt: -1 }
        : sort === 'popular'
          ? { views: -1, createdAt: -1 }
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
        {
          $lookup: {
            from: 'favorites',
            localField: '_id',
            foreignField: 'listingId',
            as: 'favoriteDocs',
          },
        },
        { $addFields: { favoriteCount: { $size: '$favoriteDocs' } } },
        { $project: { ownerDoc: 0, favoriteDocs: 0, dateConflicts: 0 } },
      ],
      meta: [{ $count: 'total' }],
    },
  });

  const [result] = await Listing.aggregate(pipeline);
  const total = result?.meta?.[0]?.total || 0;
  const items = result?.items || [];
  if (isMap) await attachMapCoordinates(items);
  const { mine } = await favoriteMeta(
    items.map((item) => item._id),
    req.user?._id
  );

  res.json({
    listings: items.map((item) =>
      serializeListing({ ...item, isFavorite: mine.has(String(item._id)) })
    ),
    total,
    page,
    pages: Math.ceil(total / limit),
    limit,
    displayCurrency,
    dates: fromDate
      ? {
          from: fromDate.toISOString().slice(0, 10),
          to: toDate.toISOString().slice(0, 10),
        }
      : null,
  });
});

export const getMyListings = asyncHandler(async (req, res) => {
  const listings = await Listing.find({ ownerId: req.user._id }).sort({ createdAt: -1 }).lean();
  const { counts, mine } = await favoriteMeta(
    listings.map((listing) => listing._id),
    req.user._id
  );

  res.json({
    listings: listings.map((listing) =>
      serializeListing(
        {
          ...listing,
          isFavorite: mine.has(String(listing._id)),
          favoriteCount: counts.get(String(listing._id)) || 0,
        },
        { includePrivate: true }
      )
    ),
  });
});

export const getListing = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) throw new ApiError(404, 'This listing could not be found.');

  const listing = await Listing.findById(id).lean();
  if (!listing) throw new ApiError(404, 'This listing could not be found.');

  const isOwner = req.user && listing.ownerId.equals(req.user._id);
  const isAdmin = req.user?.role === 'admin' || req.user?.role === 'owner';
  if (listing.hidden && !isOwner && !isAdmin) {
    throw new ApiError(404, 'This listing could not be found.');
  }

  const today = startOfTodayUTC();
  const [owner, ratingStats, bookedRanges, favoriteCount, isFavorite, response] = await Promise.all([
    User.findById(listing.ownerId).select('name avatar bio location emailVerified createdAt').lean(),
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
    Favorite.countDocuments({ listingId: listing._id }),
    req.user
      ? Favorite.exists({ userId: req.user._id, listingId: listing._id })
      : Promise.resolve(false),
    getOwnerResponseStats(listing.ownerId),
  ]);

  if (!owner) throw new ApiError(404, 'The owner of this listing could not be found.');
  const stats = ratingStats[0] || { avg: 0, count: 0 };

  if (!isOwner) {
    await Listing.updateOne({ _id: listing._id }, { $inc: { views: 1 } });
    listing.views = (listing.views || 0) + 1;
  }

  res.json({
    listing: serializeListing(
      {
        ...listing,
        owner,
        isFavorite: Boolean(isFavorite),
        favoriteCount,
      },
      { includePrivate: Boolean(isOwner || isAdmin) }
    ),
    ownerStats: {
      rating: stats.avg ? Math.round(stats.avg * 10) / 10 : 0,
      reviewCount: stats.count || 0,
      memberSince: owner.createdAt,
      bio: owner.bio || '',
      response,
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
  const location = await resolveLocation(data.location);
  const category = await findAvailableCategory(data.category);
  if (!category) {
    throw new ApiError(400, 'Choose an available category.', [
      { path: 'category', message: 'Choose an available category.' },
    ]);
  }

  const listing = await Listing.create({
    ownerId: req.user._id,
    title: data.title,
    description: data.description,
    category,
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
  if (!listing.ownerId.equals(req.user._id) && req.user.role !== 'admin') {
    throw new ApiError(403, 'You can only edit your own listings.');
  }

  const data = req.body;
  const patch = {};

  for (const field of ['title', 'description', 'dailyPrice', 'currency', 'condition', 'images']) {
    if (data[field] !== undefined) patch[field] = data[field];
  }

  if (data.category !== undefined) {
    const category = await findAvailableCategory(data.category);
    if (!category) {
      throw new ApiError(400, 'Choose an available category.', [
        { path: 'category', message: 'Choose an available category.' },
      ]);
    }
    patch.category = category;
  }

  if (data.location !== undefined) patch.location = await resolveLocation(data.location);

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

  res.json({
    listing: serializeListing(
      { ...listing.toObject(), owner: req.user },
      { includePrivate: true }
    ),
  });
});

export const setBlockedDates = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) throw new ApiError(404, 'This listing could not be found.');

  const listing = await Listing.findById(id);
  if (!listing) throw new ApiError(404, 'This listing could not be found.');
  if (!listing.ownerId.equals(req.user._id)) {
    throw new ApiError(403, 'You can only manage dates for your own listings.');
  }

  const ranges = parseBlockedRanges(req.body.ranges);

  const acceptedConflicts = ranges.length
    ? await Booking.find({
        listingId: listing._id,
        status: 'accepted',
        $or: ranges.map((range) => ({
          startDate: { $lte: range.endDate },
          endDate: { $gte: range.startDate },
        })),
      })
        .select('startDate endDate')
        .lean()
    : [];

  if (acceptedConflicts.length) {
    throw new ApiError(
      409,
      'Those dates overlap an accepted rental. Cancel or complete it before blocking the dates.'
    );
  }

  const pendingOverlaps = ranges.length
    ? await Booking.find({
        listingId: listing._id,
        status: 'pending',
        $or: ranges.map((range) => ({
          startDate: { $lte: range.endDate },
          endDate: { $gte: range.startDate },
        })),
      })
        .select('renterId startDate endDate listingId')
        .lean()
    : [];

  listing.blockedRanges = ranges;
  await listing.save();

  if (pendingOverlaps.length) {
    const ids = pendingOverlaps.map((booking) => booking._id);
    await Booking.updateMany({ _id: { $in: ids } }, { $set: { status: 'rejected' } });
    await Promise.all(
      pendingOverlaps.map((booking) =>
        createNotification({
          userId: booking.renterId,
          type: 'booking',
          title: 'A request was declined',
          body: `“${listing.title}” is no longer available for your requested dates.`,
          link: '/dashboard?tab=requests',
        })
      )
    );
  }

  res.json({
    listing: serializeListing(
      { ...listing.toObject(), owner: req.user },
      { includePrivate: true }
    ),
    rejectedRequests: pendingOverlaps.length,
  });
});

export const setListingStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) throw new ApiError(404, 'This listing could not be found.');

  const listing = await Listing.findById(id);
  if (!listing) throw new ApiError(404, 'This listing could not be found.');
  if (!listing.ownerId.equals(req.user._id)) {
    throw new ApiError(403, 'You can only change the status of your own listings.');
  }

  listing.status = req.body.status;
  await listing.save();

  res.json({
    listing: serializeListing(
      { ...listing.toObject(), owner: req.user },
      { includePrivate: true }
    ),
  });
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

  await Promise.all([
    listing.deleteOne(),
    Favorite.deleteMany({ listingId: listing._id }),
  ]);
  res.json({ message: 'Listing deleted.' });
});

/** Kept for future country-aware category shortcuts. */
export const getCountries = asyncHandler(async (req, res) => {
  res.json({ countries: COUNTRIES });
});

export { daysInclusive };
