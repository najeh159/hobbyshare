#!/usr/bin/env node
/**
 * Read-only API smoke test.
 *
 * Usage:
 *   1. Start the API (npm run dev:server or npm run dev)
 *   2. Seed demo data (npm run seed)
 *   3. npm run smoke
 *
 * Override the target with SMOKE_BASE_URL, e.g.
 *   SMOKE_BASE_URL=https://api.example.com/api npm run smoke
 */

const BASE = (process.env.SMOKE_BASE_URL || 'http://localhost:5000/api').replace(/\/$/, '');
const DEMO_EMAIL = process.env.SMOKE_EMAIL || 'demo@hobbyshare.eu';
const DEMO_PASSWORD = process.env.SMOKE_PASSWORD || 'password123';

let cookie = '';

function rememberCookies(response) {
  const setCookies = response.headers.getSetCookie?.() || [];
  if (setCookies.length) {
    cookie = setCookies.map((value) => value.split(';')[0]).join('; ');
  }
}

async function request(path, options = {}) {
  const response = await fetch(`${BASE}${path}`, {
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(cookie ? { Cookie: cookie } : {}),
      ...(options.headers || {}),
    },
  });
  rememberCookies(response);

  let body = null;
  const type = response.headers.get('content-type') || '';
  if (type.includes('application/json')) {
    body = await response.json().catch(() => null);
  }

  return { response, body };
}

function check(condition, message) {
  if (!condition) throw new Error(message);
  console.log(`  ok  ${message}`);
}

async function main() {
  console.log(`\nHobbyShare API smoke test — ${BASE}\n`);

  {
    const { response, body } = await request('/health');
    check(response.ok && body?.status === 'ok', 'GET /health returns ok');
  }

  let listingId = null;
  {
    const { response, body } = await request('/listings?limit=3');
    check(response.ok, 'GET /listings succeeds');
    check(Array.isArray(body?.listings), 'listings response contains an array');
    check(body.listings.length > 0, 'seeded listings are present');
    check(typeof body.total === 'number' && body.total >= 28, 'listing total reflects seed data');
    check(Boolean(body.displayCurrency), 'display currency is returned');
    listingId = body.listings[0].id;
  }

  {
    const { response, body } = await request('/listings?featured=true&limit=6');
    check(response.ok && body?.listings?.length > 0, 'featured listings are available');
  }

  {
    const { response, body } = await request('/categories');
    check(response.ok && Array.isArray(body?.categories), 'GET /categories returns a list');
    check(body.categories.length >= 14, 'expanded category catalogue is available');
    check(
      body.categories.includes('Cycling') && body.categories.includes('Party & Events'),
      'new built-in categories are present'
    );
    check(
      new Set(body.categories).size === body.categories.length,
      'category list has no duplicates'
    );
  }

  {
    const today = new Date();
    const day = (offset) =>
      new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() + offset))
        .toISOString()
        .slice(0, 10);
    const from = day(1);
    const to = day(2);

    const all = await request('/listings?limit=1');
    const { response, body } = await request(`/listings?from=${from}&to=${to}`);
    check(response.ok && body?.dates?.from === from && body?.dates?.to === to, 'date availability filter echoes the window');
    check(
      body.listings.every(
        (listing) => listing.availability.from <= from && listing.availability.to >= to
      ),
      'date filter respects listing availability windows'
    );
    check(body.total <= all.body.total, 'date filter never returns more than the full catalogue');

    const reversed = await request(`/listings?from=${to}&to=${from}`);
    check(reversed.response.status === 400 && reversed.body?.message, 'reversed availability window is rejected');
  }

  {
    const { response, body } = await request(`/listings/${listingId}`);
    check(response.ok && body?.listing?.id === listingId, 'GET /listings/:id returns the item');
    check(typeof body.ownerStats?.rating === 'number', 'owner rating stats are returned');
    check(Array.isArray(body.bookedRanges), 'booked ranges are returned');
  }

  {
    const { response, body } = await request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: DEMO_EMAIL, password: DEMO_PASSWORD }),
    });
    check(response.ok, 'POST /auth/login succeeds with demo credentials');
    check(body?.user?.email === DEMO_EMAIL, 'login returns the demo user');
    check(Boolean(cookie), 'session cookie is set');
  }

  {
    const { response, body } = await request('/auth/me');
    check(response.ok && body?.user?.email === DEMO_EMAIL, 'GET /auth/me returns the session user');
    check(body?.user?.emailNotifications === true, 'profile exposes the email notification preference');
  }

  {
    const { response, body } = await request('/listings/mine');
    check(response.ok && Array.isArray(body?.listings), 'GET /listings/mine succeeds');
    check(body.listings.length > 0, 'demo user owns seeded listings');
  }

  {
    const { response, body } = await request('/bookings/mine?role=renter');
    check(response.ok && Array.isArray(body?.bookings), 'renter bookings load');
    check(body.bookings.length > 0, 'demo renter has seeded bookings');
    check(
      body.bookings.every((booking) => booking.listing && booking.owner),
      'bookings include listing and owner summaries'
    );
  }

  {
    const { response, body } = await request('/bookings/mine?role=owner');
    check(response.ok && Array.isArray(body?.bookings), 'owner bookings load');
    check(body.bookings.length > 0, 'demo owner has incoming requests');
  }

  {
    const { response } = await request('/listings?category=Photography&sort=price_asc&currency=GBP');
    check(response.ok, 'filtering, sorting and currency query parameters are accepted');
  }

  {
    const { response, body } = await request('/this-route-does-not-exist');
    check(response.status === 404 && body?.message, 'unknown API routes return a JSON 404');
  }

  {
    const { response } = await request('/admin/emails');
    check(response.status === 403, 'non-admins cannot read the email outbox');
  }

  {
    const { response } = await request('/admin/category-requests');
    check(response.status === 403, 'non-admins cannot review category requests');
  }

  {
    const login = await request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'admin@hobbyshare.eu', password: DEMO_PASSWORD }),
    });
    check(login.response.ok, 'admin can sign in');

    const { response, body } = await request('/admin/emails?limit=5');
    check(response.ok && Array.isArray(body?.emails), 'admin email outbox loads');
    check(body.emails.length > 0, 'seeded email records are present');
    check(
      body.emails.every((email) => email.subject && email.to && ['sent', 'failed', 'skipped'].includes(email.status)),
      'email outbox records include recipient, subject and status'
    );
  }

  {
    const stats = await request('/admin/stats');
    check(
      stats.response.ok && stats.body?.stats?.pendingCategoryRequests >= 1,
      'admin stats count pending category requests'
    );

    const { response, body } = await request('/admin/category-requests?status=pending');
    check(response.ok && Array.isArray(body?.requests), 'admin category request queue loads');
    check(body.requests.length > 0, 'seeded category request is present');
    check(
      body.requests.every(
        (item) =>
          item.name &&
          item.status === 'pending' &&
          item.requester?.name &&
          item.requester?.email
      ),
      'category requests include name, status and requester'
    );
  }

  {
    const { response } = await request('/auth/logout', { method: 'POST' });
    check(response.ok, 'POST /auth/logout succeeds');
  }

  console.log('\nAll smoke checks passed.\n');
}

main().catch((error) => {
  console.error(`\nSmoke test failed: ${error.message}\n`);
  process.exitCode = 1;
});
