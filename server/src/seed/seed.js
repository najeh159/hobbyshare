import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDB, disconnectDB } from '../config/db.js';
import { findCountry, COUNTRIES } from '../constants.js';
import { Booking, Listing, Review, User } from '../models/index.js';
import { addDays, daysInclusive, startOfTodayUTC } from '../utils/dates.js';
import { roundMoney } from '../utils/currency.js';
import { seedBookings, seedListings, seedUsers, demoCredentials } from './data.js';

const stamp = (daysAgo) => new Date(Date.now() - daysAgo * 86400000);

async function seed() {
  await connectDB();
  console.log('[seed] Dropping existing data…');
  await mongoose.connection.dropDatabase();

  const today = startOfTodayUTC();
  const passwordHash = await bcrypt.hash(demoCredentials.password, 10);

  console.log('[seed] Creating users…');
  const userDocs = seedUsers.map((user) => {
    const country = findCountry(user.countryCode);
    if (!country) throw new Error(`Unknown country ${user.countryCode}`);
    return {
      name: user.name,
      email: user.email,
      passwordHash,
      avatar: user.avatar,
      bio: user.bio,
      phone: user.phone,
      preferredCurrency: country.currency,
      location: {
        city: user.city,
        country: country.name,
        countryCode: country.code,
      },
      createdAt: stamp(user.createdDaysAgo),
    };
  });

  const users = await User.insertMany(userDocs);
  const usersByKey = {};
  seedUsers.forEach((seedUser, index) => {
    usersByKey[seedUser.key] = users[index];
  });

  console.log('[seed] Creating listings…');
  const listingDocs = seedListings.map((listing) => {
    const owner = usersByKey[listing.owner];
    const country = findCountry(listing.countryCode);
    if (!owner) throw new Error(`Unknown user ${listing.owner}`);
    if (!country) throw new Error(`Unknown country ${listing.countryCode}`);
    return {
      ownerId: owner._id,
      title: listing.title,
      description: listing.description,
      category: listing.category,
      dailyPrice: listing.dailyPrice,
      currency: listing.currency,
      images: listing.images,
      location: {
        city: listing.city,
        country: country.name,
        countryCode: country.code,
      },
      condition: listing.condition,
      availability: {
        from: addDays(today, listing.fromDaysAgo ?? -14),
        to: addDays(today, listing.daysAhead ?? 210),
      },
      featured: Boolean(listing.featured),
      createdAt: stamp(listing.createdDaysAgo),
    };
  });

  const listings = await Listing.insertMany(listingDocs);
  const listingsByKey = {};
  seedListings.forEach((seedListing, index) => {
    listingsByKey[seedListing.key] = listings[index];
  });

  console.log('[seed] Creating bookings…');
  const bookingDocs = seedBookings.map((booking) => {
    const listing = listingsByKey[booking.listing];
    const renter = usersByKey[booking.renter];
    if (!listing) throw new Error(`Unknown listing ${booking.listing}`);
    if (!renter) throw new Error(`Unknown renter ${booking.renter}`);

    const startDate = addDays(today, booking.start);
    const endDate = addDays(today, booking.end);
    const days = daysInclusive(startDate, endDate);

    return {
      listingId: listing._id,
      renterId: renter._id,
      ownerId: listing.ownerId,
      startDate,
      endDate,
      days,
      totalPrice: roundMoney(listing.dailyPrice * days),
      currency: listing.currency,
      status: booking.status,
      createdAt: booking.status === 'pending' ? stamp(2) : stamp(6),
    };
  });

  const bookings = await Booking.insertMany(bookingDocs);

  console.log('[seed] Creating reviews…');
  const reviewDocs = [];
  seedBookings.forEach((booking, index) => {
    if (!booking.review) return;
    const inserted = bookings[index];
    reviewDocs.push({
      bookingId: inserted._id,
      authorId: inserted.renterId,
      targetUserId: inserted.ownerId,
      rating: booking.review.rating,
      comment: booking.review.comment,
      createdAt: addDays(inserted.endDate, 1),
    });
  });

  if (reviewDocs.length) await Review.insertMany(reviewDocs);

  console.log('');
  console.log('  HobbyShare demo data ready');
  console.log(`  Users:    ${users.length}`);
  console.log(`  Listings: ${listings.length}`);
  console.log(`  Bookings: ${bookings.length}`);
  console.log(`  Reviews:  ${reviewDocs.length}`);
  console.log(`  Countries:${COUNTRIES.length}`);
  console.log('');
  console.log(`  Demo login: ${demoCredentials.email} / ${demoCredentials.password}`);
  console.log('');
}

seed()
  .catch((error) => {
    console.error('[seed] Failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDB();
  });
