#!/usr/bin/env node
/**
 * Bulk-add real listings to HobbyShare.
 *
 * Usage:
 *   HOBBYSHARE_EMAIL=you@example.com HOBBYSHARE_PASSWORD=… \
 *     npm run import:listings -- --file content/listings.json --dry-run
 *
 * Or reuse an existing browser session:
 *   HOBBYSHARE_COOKIE="hs_token=…" npm run import:listings -- --file content/listings.json
 *
 * Options:
 *   --file <path>       JSON file with { profile?, listings: [] } (default content/listings.json)
 *   --base <url>        API origin (default HOBBYSHARE_BASE or https://hobbyshare.onrender.com)
 *   --dry-run           Validate and print, without changing anything
 *   --update            Update listings whose title already exists instead of skipping them
 *   --min-photos <n>    Required photos per listing (default 2)
 *   --allow-one-photo   Shorthand for --min-photos 1
 *   --delete <title>    Delete your listings with that exact title (repeatable);
 *                       with no --file this only deletes and exits
 *
 * The JSON file is intentionally boring: every listing needs real photos, an
 * honest description and a location. No copy is generated here.
 */
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';

const args = process.argv.slice(2);
const flag = (name) => {
  const index = args.indexOf(name);
  return index === -1 ? '' : args[index + 1] || '';
};
const has = (name) => args.includes(name);

const base = (flag('--base') || process.env.HOBBYSHARE_BASE || 'https://hobbyshare.onrender.com').replace(/\/+$/, '');
const file = path.resolve(flag('--file') || 'content/listings.json');
const dryRun = has('--dry-run');
const updateExisting = has('--update');
const allowEphemeral = has('--allow-ephemeral');
const minPhotos = has('--allow-one-photo') ? 1 : Number(flag('--min-photos') || 2);
const deleteQueries = args.flatMap((value, index) => (args[index - 1] === '--delete' && value ? [value] : []));
const deleteOnly = deleteQueries.length > 0 && !has('--file');
const pauseMs = Number(flag('--pause') || 900);

const MIME = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.gif': 'image/gif',
};

const DATE = new Date().toISOString().slice(0, 10);
const IN_A_YEAR = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

const problems = [];
const warnings = [];

function fail(message) {
  problems.push(message);
}
function warn(message) {
  warnings.push(message);
}
function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function normalizeTitle(value) {
  return String(value || '').trim().toLowerCase();
}

async function request(method, endpoint, { body, form, cookie } = {}) {
  const headers = {};
  if (body) headers['content-type'] = 'application/json';
  if (cookie) headers.cookie = cookie;

  const response = await fetch(`${base}/api${endpoint}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : form,
  });

  const text = await response.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    data = text;
  }

  const setCookies = response.headers.getSetCookie?.() || [];
  const rawCookie = setCookies[0] || response.headers.get('set-cookie') || '';
  return {
    status: response.status,
    ok: response.ok,
    data,
    cookie: rawCookie ? rawCookie.split(';')[0] : '',
  };
}

async function login() {
  if (process.env.HOBBYSHARE_COOKIE) {
    return process.env.HOBBYSHARE_COOKIE;
  }

  const email = process.env.HOBBYSHARE_EMAIL;
  const password = process.env.HOBBYSHARE_PASSWORD;
  if (!email || !password) {
    throw new Error(
      'Set HOBBYSHARE_EMAIL and HOBBYSHARE_PASSWORD (or HOBBYSHARE_COOKIE) before importing.'
    );
  }

  const result = await request('POST', '/auth/login', { body: { email, password } });
  if (!result.ok || !result.cookie) {
    throw new Error(`Login failed (${result.status}): ${result.data?.message || 'no session cookie'}`);
  }
  return result.cookie;
}

function checkListing(listing, index) {
  const label = `listing ${index + 1}${listing?.title ? ` (“${listing.title}”)` : ''}`;

  if (!listing || typeof listing !== 'object') {
    fail(`${label}: not an object`);
    return;
  }
  if (!String(listing.title || '').trim()) fail(`${label}: missing title`);
  if (String(listing.title || '').length > 100) fail(`${label}: title is longer than 100 characters`);
  if (String(listing.description || '').trim().length < 20) {
    fail(`${label}: description must be at least 20 characters`);
  }
  if (String(listing.description || '').trim().length < 120) {
    warn(`${label}: description is short. Say what is included, what condition it is in and what to bring.`);
  }
  if (/\b(todo|lorem ipsum|placeholder|sdfsdf)\b/i.test(`${listing.title} ${listing.description}`)) {
    fail(`${label}: placeholder text found — write the real description first`);
  }
  if (!listing.category) fail(`${label}: missing category`);
  if (!Number(listing.dailyPrice) || Number(listing.dailyPrice) <= 0) {
    fail(`${label}: dailyPrice must be greater than zero`);
  }
  if (!listing.currency) fail(`${label}: missing currency`);
  if (!listing.condition) fail(`${label}: missing condition`);
  if (!listing.location?.city || !listing.location?.countryCode) {
    fail(`${label}: location.city and location.countryCode are required`);
  }
  if (!Array.isArray(listing.images) || listing.images.length < minPhotos) {
    fail(`${label}: needs at least ${minPhotos} photo${minPhotos === 1 ? '' : 's'}`);
  }
}

async function resolvePhoto(entry) {
  if (/^https?:\/\//i.test(entry) || entry.startsWith('/uploads/')) {
    return { url: entry, local: false };
  }
  const absolute = path.resolve(path.dirname(file), entry);
  try {
    const info = await stat(absolute);
    if (!info.isFile()) throw new Error('not a file');
    if (info.size > 8 * 1024 * 1024) {
      warn(`${entry}: larger than 8 MB; compress it before uploading`);
    }
    return { url: absolute, local: true, size: info.size };
  } catch (error) {
    fail(`${entry}: photo not found (${error.message})`);
    return { url: absolute, local: true, missing: true };
  }
}

async function uploadPhotos(entries, cookie) {
  const direct = [];
  const local = [];
  for (const entry of entries) {
    if (/^https?:\/\//i.test(entry) || entry.startsWith('/uploads/')) direct.push(entry);
    else local.push(path.resolve(path.dirname(file), entry));
  }

  if (!local.length) return { urls: direct, storage: 'remote' };

  const form = new FormData();
  for (const absolute of local) {
    const bytes = await readFile(absolute);
    const type = MIME[path.extname(absolute).toLowerCase()] || 'application/octet-stream';
    form.append('images', new Blob([bytes], { type }), path.basename(absolute));
  }

  const result = await request('POST', '/uploads', { form, cookie });
  if (!result.ok || !Array.isArray(result.data?.urls)) {
    throw new Error(`Photo upload failed (${result.status}): ${result.data?.message || 'unknown error'}`);
  }
  return { urls: [...direct, ...result.data.urls], storage: result.data.storage || 'unknown' };
}

async function main() {
  if (!Number.isFinite(minPhotos) || minPhotos < 1) {
    throw new Error('--min-photos must be a number of at least 1');
  }

  let payload = { listings: [] };
  let listings = [];
  if (!deleteOnly) {
    try {
      payload = JSON.parse(await readFile(file, 'utf8'));
    } catch (error) {
      throw new Error(`Could not read ${file}: ${error.message}`);
    }

    listings = Array.isArray(payload) ? payload : payload.listings;
    if (!Array.isArray(listings) || !listings.length) {
      throw new Error('The file must contain a non-empty "listings" array.');
    }

    if (payload.profile) {
      const profile = payload.profile;
      if (!profile.bio || String(profile.bio).trim().length < 40) {
        warn('profile.bio is missing or short. A complete profile helps renters trust the listing.');
      }
      if (!profile.location?.city || !profile.location?.countryCode) {
        warn('profile.location is missing. Fill it in so the profile looks complete.');
      }
    } else {
      warn('No "profile" block. Only listings will be added; the owner profile stays as it is.');
    }

    listings.forEach(checkListing);
    for (const listing of listings) {
      if (!Array.isArray(listing?.images)) continue;
      for (const image of listing.images) await resolvePhoto(image);
    }

    console.log(`\nHobbyShare listing import`);
    console.log(`  API:     ${base}`);
    console.log(`  File:    ${file}`);
    console.log(`  Listings:${String(listings.length).padStart(3)}`);
    console.log(
      `  Mode:    ${dryRun ? 'dry run' : updateExisting ? 'create + update by title' : 'create, skip existing titles'}`
    );
  } else {
    console.log(`\nHobbyShare listing cleanup`);
    console.log(`  API:     ${base}`);
    console.log(`  Delete:  ${deleteQueries.join(', ')}`);
  }

  if (problems.length) {
    console.error(`\n${problems.length} problem(s):`);
    for (const problem of problems) console.error(`  ✗ ${problem}`);
    process.exitCode = 1;
    return;
  }
  if (warnings.length) {
    console.log(`\n${warnings.length} warning(s):`);
    for (const warning of warnings) console.log(`  ! ${warning}`);
  }

  if (dryRun) {
    console.log('\nDry run complete. Nothing was changed.');
    return;
  }

  const cookie = await login();
  console.log('\nSigned in.');

  if (deleteQueries.length) {
    const mine = await request('GET', '/listings/mine', { cookie });
    if (!mine.ok) {
      throw new Error(`Could not read your listings (${mine.status}): ${mine.data?.message || 'unknown error'}`);
    }
    const all = mine.data?.listings || [];

    for (const query of deleteQueries) {
      const wanted = normalizeTitle(query);
      const matches = all.filter(
        (listing) => String(listing.id) === query || normalizeTitle(listing.title) === wanted
      );

      if (!matches.length) {
        console.error(`  ✗ “${query}”: no listing of yours has that title or id`);
        process.exitCode = 1;
        continue;
      }
      if (matches.length > 1) {
        console.log(`  ! “${query}” matches ${matches.length} listings; deleting all of them`);
      }

      for (const listing of matches) {
        const result = await request('DELETE', `/listings/${listing.id}`, { cookie });
        if (result.ok) {
          console.log(`  ✓ deleted “${listing.title}” (${listing.id})`);
        } else {
          console.error(`  ✗ “${listing.title}” (${listing.id}): ${result.status} ${result.data?.message || ''}`);
          process.exitCode = 1;
        }
        await sleep(pauseMs);
      }
    }

    if (deleteOnly) return;
  }

  if (payload.profile) {
    const result = await request('PATCH', '/users/me', { body: payload.profile, cookie });
    if (!result.ok) {
      throw new Error(`Profile update failed (${result.status}): ${result.data?.message || 'unknown error'}`);
    }
    console.log('Profile updated.');
    await sleep(pauseMs);
  }

  const mine = await request('GET', '/listings/mine', { cookie });
  if (!mine.ok) {
    throw new Error(`Could not read your listings (${mine.status}): ${mine.data?.message || 'unknown error'}`);
  }
  const existing = new Map(
    (mine.data?.listings || []).map((listing) => [normalizeTitle(listing.title), listing])
  );

  let created = 0;
  let updated = 0;
  let skipped = 0;
  let failed = 0;

  for (const [index, listing] of listings.entries()) {
    const label = `${index + 1}/${listings.length} “${listing.title}”`;
    const match = existing.get(normalizeTitle(listing.title));

    if (match && !updateExisting) {
      console.log(`  – ${label}: already exists, skipped`);
      skipped += 1;
      continue;
    }

    try {
      const uploaded = await uploadPhotos(listing.images, cookie);
      if (
        uploaded.storage === 'local' &&
        !allowEphemeral &&
        !/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(base)
      ) {
        throw new Error(
          'photos were stored on the server disk, which disappears on Render restarts. ' +
            'Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET first, ' +
            'or pass --allow-ephemeral if you accept losing them.'
        );
      }
      const body = {
        title: listing.title.trim(),
        description: listing.description.trim(),
        category: listing.category,
        dailyPrice: Number(listing.dailyPrice),
        currency: listing.currency,
        images: uploaded.urls,
        location: listing.location,
        condition: listing.condition,
        availability: listing.availability || { from: DATE, to: IN_A_YEAR },
      };

      const result = match
        ? await request('PATCH', `/listings/${match.id}`, { body, cookie })
        : await request('POST', '/listings', { body, cookie });

      if (!result.ok) {
        throw new Error(`${result.status}: ${result.data?.message || 'unknown error'}`);
      }
      if (match) {
        console.log(`  ✎ ${label}: updated`);
        updated += 1;
      } else {
        console.log(`  ✓ ${label}: created`);
        created += 1;
      }
    } catch (error) {
      console.error(`  ✗ ${label}: ${error.message}`);
      failed += 1;
    }

    await sleep(pauseMs);
  }

  console.log(`\nDone. ${created} created, ${updated} updated, ${skipped} skipped, ${failed} failed.`);
  console.log('Check the result at /explore and edit any wording or photo that does not match the item.');
  if (failed) process.exitCode = 1;
}

main().catch((error) => {
  console.error(`\n✗ ${error.message}`);
  process.exitCode = 1;
});
