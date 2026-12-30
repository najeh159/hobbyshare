import assert from 'node:assert/strict';
import test from 'node:test';
import { parseDateOnly } from '../src/utils/dates.js';
import {
  blockedDatesSchema,
  createBookingSchema,
  createListingSchema,
} from '../src/validation/schemas.js';

test('parseDateOnly rejects impossible calendar dates', () => {
  assert.equal(parseDateOnly('2027-02-31'), null);
  assert.equal(parseDateOnly('2027-13-01'), null);
  assert.equal(parseDateOnly('2027-01-00'), null);
  assert.equal(parseDateOnly('2027-02-29'), null);
});

test('parseDateOnly accepts valid dates, including leap day', () => {
  assert.equal(
    parseDateOnly('2028-02-29')?.toISOString(),
    '2028-02-29T00:00:00.000Z'
  );
  assert.equal(
    parseDateOnly('2027-02-28')?.toISOString(),
    '2027-02-28T00:00:00.000Z'
  );
});

test('booking schema rejects impossible rental dates', () => {
  const result = createBookingSchema.safeParse({
    listingId: '507f1f77bcf86cd799439011',
    startDate: '2027-02-31',
    endDate: '2027-03-02',
  });

  assert.equal(result.success, false);
});

test('listing availability schema rejects impossible dates', () => {
  const result = createListingSchema.shape.availability.safeParse({
    from: '2027-02-31',
    to: '2027-03-10',
  });

  assert.equal(result.success, false);
});

test('blocked-date schema rejects impossible dates', () => {
  const result = blockedDatesSchema.safeParse({
    ranges: [{ startDate: '2027-02-01', endDate: '2027-02-31' }],
  });

  assert.equal(result.success, false);
});

test('date schemas accept valid leap-day dates', () => {
  const booking = createBookingSchema.safeParse({
    listingId: '507f1f77bcf86cd799439011',
    startDate: '2028-02-29',
    endDate: '2028-03-01',
  });

  const availability = createListingSchema.shape.availability.safeParse({
    from: '2028-02-29',
    to: '2028-03-01',
  });

  const blocked = blockedDatesSchema.safeParse({
    ranges: [{ startDate: '2028-02-29', endDate: '2028-02-29' }],
  });

  assert.equal(booking.success, true);
  assert.equal(availability.success, true);
  assert.equal(blocked.success, true);
});