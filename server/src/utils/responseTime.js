import { Booking, Message } from '../models/index.js';

const CACHE_TTL_MS = 5 * 60 * 1000;
const cache = new Map();

const MAX_BOOKINGS = 60;
const MAX_MESSAGES = 3000;

function median(values) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? Math.round((sorted[middle - 1] + sorted[middle]) / 2)
    : Math.round(sorted[middle]);
}

function labelFor(minutes) {
  if (minutes == null) return '';
  if (minutes <= 60) return 'Usually replies within an hour';
  if (minutes <= 240) return 'Usually replies within a few hours';
  if (minutes <= 1440) return 'Usually replies within a day';
  if (minutes <= 4320) return 'Usually replies within a few days';
  return 'Usually replies within a week';
}

/**
 * Estimates how quickly an owner replies in rental conversations.
 *
 * A sample is the gap between a renter message and the owner's next reply,
 * measured only on accepted or completed rentals. One-off slow replies from
 * years ago are avoided by looking at the most recent conversations, and a
 * badge is only returned once there are at least two real samples.
 */
export async function getOwnerResponseStats(ownerId) {
  const key = String(ownerId);
  const cached = cache.get(key);
  if (cached && Date.now() - cached.at < CACHE_TTL_MS) return cached.value;

  const empty = { medianMinutes: null, sampleSize: 0, label: '' };

  try {
    const bookings = await Booking.find({
      ownerId,
      status: { $in: ['accepted', 'completed'] },
    })
      .sort({ createdAt: -1 })
      .limit(MAX_BOOKINGS)
      .select('_id')
      .lean();

    if (!bookings.length) {
      cache.set(key, { at: Date.now(), value: empty });
      return empty;
    }

    const messages = await Message.find({
      bookingId: { $in: bookings.map((booking) => booking._id) },
    })
      .select('bookingId senderId createdAt')
      .sort({ createdAt: 1 })
      .limit(MAX_MESSAGES)
      .lean();

    const byBooking = new Map();
    for (const message of messages) {
      const id = String(message.bookingId);
      if (!byBooking.has(id)) byBooking.set(id, []);
      byBooking.get(id).push(message);
    }

    const samples = [];
    for (const conversation of byBooking.values()) {
      let waitingSince = null;
      for (const message of conversation) {
        const fromOwner = String(message.senderId) === key;
        if (!fromOwner) {
          if (!waitingSince) waitingSince = new Date(message.createdAt);
          continue;
        }
        if (!waitingSince) continue;
        const minutes = (new Date(message.createdAt) - waitingSince) / 60000;
        // Ignore gaps over a week: those conversations were effectively dormant.
        if (Number.isFinite(minutes) && minutes >= 0 && minutes <= 7 * 24 * 60) {
          samples.push(minutes);
        }
        waitingSince = null;
      }
    }

    const value =
      samples.length >= 2
        ? {
            medianMinutes: median(samples),
            sampleSize: samples.length,
            label: labelFor(median(samples)),
          }
        : empty;

    cache.set(key, { at: Date.now(), value });
    return value;
  } catch (error) {
    console.error('[response-time]', error.message);
    return empty;
  }
}

/** Called after an owner replies so the next profile view reflects it quickly. */
export function clearOwnerResponseCache(ownerId) {
  cache.delete(String(ownerId));
}
