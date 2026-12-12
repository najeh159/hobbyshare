import mongoose from 'mongoose';
import { connectDB, disconnectDB } from '../config/db.js';
import { Listing } from '../models/index.js';
import { geocodeLocation } from '../utils/geocode.js';

/**
 * Backfills coordinates for listings that predate map search.
 * Safe to run repeatedly: listings that already have coordinates are skipped.
 */
async function run() {
  await connectDB();
  const listings = await Listing.find({
    $or: [
      { 'location.coordinates.lat': { $in: [null, 0] } },
      { 'location.coordinates.lat': { $exists: false } },
    ],
  }).select('title location');

  console.log(`[geocode] ${listings.length} listing(s) need coordinates.`);

  let updated = 0;
  for (const listing of listings) {
    const result = await geocodeLocation(
      listing.location?.city,
      listing.location?.countryCode,
      listing.location?.country
    );
    if (!result) {
      console.log(`[geocode] no match: ${listing.title} (${listing.location?.city})`);
      continue;
    }
    listing.location.coordinates = { lat: result.lat, lng: result.lng };
    await listing.save();
    updated += 1;
    console.log(`[geocode] ${listing.title} → ${result.lat}, ${result.lng} (${result.source})`);
  }

  console.log(`[geocode] Updated ${updated} of ${listings.length}.`);
  await disconnectDB();
}

run().catch(async (error) => {
  console.error('[geocode] Failed:', error.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
