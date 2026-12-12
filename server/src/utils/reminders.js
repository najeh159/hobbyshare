import { Booking } from '../models/index.js';
import { env } from '../config/env.js';
import { startOfTodayUTC } from './dates.js';
import { createNotifications } from './notify.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const CHECK_INTERVAL_MS = 15 * 60 * 1000;

const shortDate = (value) => new Date(value).toISOString().slice(0, 10);

function dayWord(offset) {
  if (offset === 0) return 'today';
  if (offset === 1) return 'tomorrow';
  return `in ${offset} days`;
}

async function remindPickups(today, dayAfter) {
  const bookings = await Booking.find({
    status: 'accepted',
    pickupReminderSentAt: null,
    startDate: { $gte: today, $lt: dayAfter },
  })
    .populate('listingId', 'title')
    .lean();

  for (const booking of bookings) {
    const claimed = await Booking.updateOne(
      { _id: booking._id, pickupReminderSentAt: null },
      { $set: { pickupReminderSentAt: new Date() } }
    );
    if (!claimed.modifiedCount) continue;

    const title = booking.listingId?.title || 'your rental';
    const offset = Math.round((new Date(booking.startDate) - today) / DAY_MS);
    const when = dayWord(offset);
    const date = shortDate(booking.startDate);

    await createNotifications([
      {
        userId: booking.renterId,
        type: 'booking',
        title: `Pick-up ${when}: ${title}`,
        body: `Your rental starts ${when} (${date}). Agree on a time and place with the owner, and bring a photo ID.`,
        link: '/dashboard?tab=active',
      },
      {
        userId: booking.ownerId,
        type: 'booking',
        title: `Rental starts ${when}: ${title}`,
        body: `The rental begins ${when} (${date}). Check the handover checklist and confirm the pick-up details.`,
        link: '/dashboard?tab=active',
      },
    ]);
  }

  return bookings.length;
}

async function remindReturns(today, dayAfter) {
  const bookings = await Booking.find({
    status: 'accepted',
    returnReminderSentAt: null,
    endDate: { $gte: today, $lt: dayAfter },
  })
    .populate('listingId', 'title')
    .lean();

  for (const booking of bookings) {
    const claimed = await Booking.updateOne(
      { _id: booking._id, returnReminderSentAt: null },
      { $set: { returnReminderSentAt: new Date() } }
    );
    if (!claimed.modifiedCount) continue;

    const title = booking.listingId?.title || 'your rental';
    const offset = Math.round((new Date(booking.endDate) - today) / DAY_MS);
    const when = dayWord(offset);
    const date = shortDate(booking.endDate);

    await createNotifications([
      {
        userId: booking.renterId,
        type: 'booking',
        title: `Return ${when}: ${title}`,
        body: `“${title}” is due back ${when} (${date}). Clean it, pack the accessories and confirm the return with the owner.`,
        link: '/dashboard?tab=active',
      },
      {
        userId: booking.ownerId,
        type: 'booking',
        title: `Gear due back ${when}: ${title}`,
        body: `“${title}” is due back ${when} (${date}). Arrange the return and inspect the item together.`,
        link: '/dashboard?tab=active',
      },
    ]);
  }

  return bookings.length;
}

/**
 * Sends at most one pick-up and one return reminder per booking. Free Render
 * instances sleep, so a reminder that was due while asleep is sent as soon as
 * the service wakes during the same or the following day. The conditional
 * update makes concurrent runs safe.
 */
export async function runReminderSweep() {
  const today = startOfTodayUTC();
  const dayAfter = new Date(today.getTime() + 2 * DAY_MS);
  const [pickups, returns] = await Promise.all([
    remindPickups(today, dayAfter),
    remindReturns(today, dayAfter),
  ]);
  if (pickups || returns) {
    console.log(`[reminders] processed ${pickups} pick-up and ${returns} return reminder(s)`);
  }
  return { pickups, returns };
}

let timer = null;
let startupTimer = null;

export function startReminderScheduler() {
  if (!env.remindersEnabled || timer) return;
  const run = () => {
    runReminderSweep().catch((error) => console.error('[reminders]', error.message));
  };
  startupTimer = setTimeout(run, 20 * 1000);
  startupTimer.unref?.();
  timer = setInterval(run, CHECK_INTERVAL_MS);
  timer.unref?.();
  console.log('[reminders] scheduler started');
}

export function stopReminderScheduler() {
  if (startupTimer) clearTimeout(startupTimer);
  if (timer) clearInterval(timer);
  startupTimer = null;
  timer = null;
}
