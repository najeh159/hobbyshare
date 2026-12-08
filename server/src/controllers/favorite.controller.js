import mongoose from 'mongoose';
import { Favorite, Listing } from '../models/index.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { serializeListing } from '../utils/serialize.js';

export const toggleFavorite = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) throw new ApiError(404, 'This listing could not be found.');

  const listing = await Listing.findById(id).select('ownerId hidden status');
  if (!listing) throw new ApiError(404, 'This listing could not be found.');
  if (listing.hidden && !listing.ownerId.equals(req.user._id) && req.user.role !== 'admin') {
    throw new ApiError(404, 'This listing could not be found.');
  }

  const removed = await Favorite.findOneAndDelete({ userId: req.user._id, listingId: listing._id });
  if (!removed) {
    try {
      await Favorite.create({ userId: req.user._id, listingId: listing._id });
    } catch (error) {
      if (error.code !== 11000) throw error;
    }
  }

  const favoriteCount = await Favorite.countDocuments({ listingId: listing._id });
  res.json({ favorited: !removed, favoriteCount });
});

export const listFavorites = asyncHandler(async (req, res) => {
  const favorites = await Favorite.find({ userId: req.user._id })
    .sort({ createdAt: -1 })
    .populate({
      path: 'listingId',
      populate: { path: 'ownerId', select: 'name avatar location' },
    })
    .lean();

  const listings = favorites
    .map((favorite) => favorite.listingId)
    .filter(Boolean)
    .filter((listing) => !listing.hidden && listing.status === 'active');

  const counts = await Favorite.aggregate([
    { $match: { listingId: { $in: listings.map((listing) => listing._id) } } },
    { $group: { _id: '$listingId', count: { $sum: 1 } } },
  ]);
  const countByListing = new Map(counts.map((row) => [String(row._id), row.count]));

  res.json({
    listings: listings.map((listing) =>
      serializeListing({
        ...listing,
        owner: listing.ownerId,
        isFavorite: true,
        favoriteCount: countByListing.get(String(listing._id)) || 0,
      })
    ),
  });
});

export const removeFavorite = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) throw new ApiError(404, 'This listing could not be found.');
  await Favorite.deleteOne({ userId: req.user._id, listingId: id });
  res.json({ favorited: false });
});
