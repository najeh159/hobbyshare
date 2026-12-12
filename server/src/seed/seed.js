import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDB, disconnectDB } from '../config/db.js';
import { findCountry, COUNTRIES, CATEGORIES } from '../constants.js';
import {
  Booking,
  CategoryRequest,
  EmailMessage,
  Favorite,
  Listing,
  Message,
  Notification,
  Report,
  Review,
  User,
} from '../models/index.js';
import { addDays, daysInclusive, startOfTodayUTC } from '../utils/dates.js';
import { roundMoney } from '../utils/currency.js';
import { renderNotificationEmail } from '../utils/emailTemplates.js';
import { CITY_COORDS } from '../utils/geocode.js';
import {
  adminCredentials,
  demoCredentials,
  seedBookings,
  seedListings,
  seedUsers,
} from './data.js';

const stamp = (daysAgo) => new Date(Date.now() - daysAgo * 86400000);

const BLOCKED_DATES = {
  longboard: [{ start: 12, end: 14, note: 'Owner away for the weekend' }],
  fuji: [{ start: 5, end: 8, note: 'Sensor service' }],
  kayak: [{ start: 20, end: 24, note: 'Reserved for a club trip' }],
};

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
      role: user.role || 'user',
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
    const coords =
      CITY_COORDS[`${String(listing.city).trim().toLowerCase()}|${country.code}`] || null;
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
        coordinates: coords ? { lat: coords[0], lng: coords[1] } : { lat: null, lng: null },
      },
      condition: listing.condition,
      availability: {
        from: addDays(today, -Math.abs(listing.fromDaysAgo ?? 14)),
        to: addDays(today, listing.daysAhead ?? 210),
      },
      blockedRanges: (BLOCKED_DATES[listing.key] || []).map((range) => ({
        startDate: addDays(today, range.start),
        endDate: addDays(today, range.end),
        note: range.note,
      })),
      status: 'active',
      views: listing.featured ? 140 : Math.floor(Math.random() * 80),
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

  console.log('[seed] Creating favorites, messages and notifications…');
  const maya = usersByKey.maya;
  const admin = usersByKey.admin;

  const favoriteKeys = ['fuji', 'tent', 'turntable', 'climbing', 'sewing'];
  const favoriteDocs = favoriteKeys
    .filter((key) => listingsByKey[key])
    .map((key, index) => ({
      userId: maya._id,
      listingId: listingsByKey[key]._id,
      createdAt: stamp(index + 1),
    }));
  if (favoriteDocs.length) await Favorite.insertMany(favoriteDocs);

  const acceptedBooking = bookings.find((booking) => booking.status === 'accepted');
  if (acceptedBooking) {
    await Message.insertMany([
      {
        bookingId: acceptedBooking._id,
        senderId: acceptedBooking.renterId,
        body: 'Hi! Looking forward to picking this up this weekend. What time works for handover?',
        readAt: new Date(),
        createdAt: new Date(Date.now() - 26 * 3600000),
      },
      {
        bookingId: acceptedBooking._id,
        senderId: acceptedBooking.ownerId,
        body: 'Saturday morning works well — 10:00 at the address on my profile. See you then!',
        createdAt: new Date(Date.now() - 20 * 3600000),
      },
    ]);
  }

  const pendingForMaya = bookings.find(
    (booking) => booking.status === 'pending' && booking.ownerId.equals(maya._id)
  );
  const pendingListing = pendingForMaya
    ? Object.values(listingsByKey).find((listing) => listing._id.equals(pendingForMaya.listingId))
    : null;

  const notificationDocs = [
    {
      userId: maya._id,
      type: 'system',
      title: 'Welcome to HobbyShare',
      body: 'Save the gear you love, message owners and keep every request in one dashboard.',
      link: '/explore',
      readAt: null,
      createdAt: stamp(4),
    },
  ];
  if (pendingForMaya && pendingListing) {
    notificationDocs.push({
      userId: maya._id,
      type: 'booking',
      title: 'New rental request',
      body: `Someone wants to rent “${pendingListing.title}”. Review the dates and respond.`,
      link: '/dashboard?tab=incoming',
      readAt: null,
      createdAt: stamp(1),
    });
  }
  await Notification.insertMany(notificationDocs);

  console.log('[seed] Creating category requests…');
  const categoryRequests = await CategoryRequest.insertMany([
    {
      name: 'Pottery & Ceramics',
      nameKey: 'pottery & ceramics',
      requestedBy: usersByKey.ines._id,
      note: 'Kilns, wheels and clay tools for weekend workshops.',
      status: 'pending',
      createdAt: stamp(3),
    },
    {
      name: 'Crypto Mining Rigs',
      nameKey: 'crypto mining rigs',
      requestedBy: usersByKey.daan._id,
      note: 'I have a spare rig I could rent out.',
      status: 'rejected',
      reviewedBy: admin._id,
      reviewedAt: stamp(6),
      resolutionNote: 'Not a hobby rental category for this marketplace.',
      createdAt: stamp(8),
    },
  ]);

  const emailSamples = [
    {
      userId: maya._id,
      to: maya.email,
      type: 'system',
      title: 'Welcome to HobbyShare',
      body: 'Save the gear you love, message owners and keep every request in one dashboard.',
      link: '/explore',
      createdAt: stamp(4),
    },
  ];
  if (pendingForMaya && pendingListing) {
    emailSamples.push({
      userId: maya._id,
      to: maya.email,
      type: 'booking',
      title: 'New rental request',
      body: `Someone wants to rent “${pendingListing.title}”. Review the dates and respond.`,
      link: '/dashboard?tab=incoming',
      createdAt: stamp(1),
    });
  }
  if (acceptedBooking) {
    const renter = users.find((user) => user._id.equals(acceptedBooking.renterId));
    const acceptedListing = Object.values(listingsByKey).find((listing) =>
      listing._id.equals(acceptedBooking.listingId)
    );
    if (renter && acceptedListing) {
      emailSamples.push({
        userId: renter._id,
        to: renter.email,
        type: 'booking',
        title: 'Your rental was accepted',
        body: `“${acceptedListing.title}” is confirmed. Message the owner to arrange handover.`,
        link: '/dashboard?tab=active',
        createdAt: stamp(2),
      });
    }
  }
  await EmailMessage.insertMany(
    emailSamples.map((sample) => {
      const rendered = renderNotificationEmail({
        recipientName: users.find((user) => user._id.equals(sample.userId))?.name,
        title: sample.title,
        body: sample.body,
        link: sample.link,
      });
      return {
        ...sample,
        subject: rendered.subject,
        text: rendered.text,
        html: rendered.html,
        status: 'sent',
        provider: 'console',
      };
    })
  );

  const drone = listingsByKey.drone;
  if (drone) {
    await Report.create({
      reporterId: usersByKey.elin._id,
      targetType: 'listing',
      targetId: drone._id,
      reason: 'Inaccurate listing',
      details: 'The photos appear to show a newer model than the description mentions.',
      status: 'open',
      createdAt: stamp(1),
    });
    await Notification.create({
      userId: admin._id,
      type: 'system',
      title: 'New content report',
      body: 'Inaccurate listing — reported by Elin Lindqvist.',
      link: '/admin',
      readAt: null,
      createdAt: stamp(1),
    });
  }

  console.log('');
  console.log('  HobbyShare demo data ready');
  console.log(`  Users:         ${users.length}`);
  console.log(`  Listings:      ${listings.length}`);
  console.log(`  Bookings:      ${bookings.length}`);
  console.log(`  Reviews:       ${reviewDocs.length}`);
  console.log(`  Favorites:     ${favoriteDocs.length}`);
  console.log(`  Emails:        ${emailSamples.length}`);
  console.log(`  Categories:    ${CATEGORIES.length} built-in, ${categoryRequests.length} requests`);
  console.log(`  Reports:       1`);
  console.log(`  Countries:     ${COUNTRIES.length}`);
  console.log('');
  console.log(`  Demo login:    ${demoCredentials.email} / ${demoCredentials.password}`);
  console.log(`  Admin login:   ${adminCredentials.email} / ${adminCredentials.password}`);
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
