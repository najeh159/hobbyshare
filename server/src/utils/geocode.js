import { env } from '../config/env.js';

/**
 * Coordinates for the cities that appear in seed data and common European
 * markets. A local table keeps listing creation instant and avoids hammering
 * the public Nominatim service. Unknown cities fall back to Nominatim.
 */
const CITY_COORDS = {
  'amsterdam|NL': [52.3676, 4.9041],
  'rotterdam|NL': [51.9244, 4.4777],
  'utrecht|NL': [52.0907, 5.1214],
  'the hague|NL': [52.0705, 4.3007],
  'berlin|DE': [52.52, 13.405],
  'munich|DE': [48.1351, 11.582],
  'hamburg|DE': [53.5511, 9.9937],
  'cologne|DE': [50.9375, 6.9603],
  'paris|FR': [48.8566, 2.3522],
  'lyon|FR': [45.764, 4.8357],
  'marseille|FR': [43.2965, 5.3698],
  'lisbon|PT': [38.7223, -9.1393],
  'porto|PT': [41.1579, -8.6291],
  'london|GB': [51.5072, -0.1276],
  'manchester|GB': [53.4808, -2.2426],
  'edinburgh|GB': [55.9533, -3.1883],
  'copenhagen|DK': [55.6761, 12.5683],
  'aarhus|DK': [56.1629, 10.2039],
  'vienna|AT': [48.2082, 16.3738],
  'barcelona|ES': [41.3874, 2.1686],
  'madrid|ES': [40.4168, -3.7038],
  'valencia|ES': [39.4699, -0.3763],
  'milan|IT': [45.4642, 9.19],
  'rome|IT': [41.9028, 12.4964],
  'stockholm|SE': [59.3293, 18.0686],
  'gothenburg|SE': [57.7089, 11.9746],
  'zurich|CH': [47.3769, 8.5417],
  'geneva|CH': [46.2044, 6.1432],
  'dublin|IE': [53.3498, -6.2603],
  'brussels|BE': [50.8503, 4.3517],
  'antwerp|BE': [51.2194, 4.4025],
  'prague|CZ': [50.0755, 14.4378],
  'warsaw|PL': [52.2297, 21.0122],
  'krakow|PL': [50.0647, 19.945],
  'budapest|HU': [47.4979, 19.0402],
  'athens|GR': [37.9838, 23.7275],
  'helsinki|FI': [60.1699, 24.9384],
  'oslo|NO': [59.9139, 10.7522],
  'tallinn|EE': [59.437, 24.7536],
  'riga|LV': [56.9496, 24.1052],
  'vilnius|LT': [54.6872, 25.2797],
  'bratislava|SK': [48.1486, 17.1077],
  'ljubljana|SI': [46.0569, 14.5058],
  'zagreb|HR': [45.815, 15.9819],
  'bucharest|RO': [44.4268, 26.1025],
  'cluj-napoca|RO': [46.7712, 23.6236],
  'luxembourg|LU': [49.6116, 6.1319],
};

const cache = new Map();
let lastNominatimAt = 0;

function fromTable(city, countryCode) {
  const key = `${String(city || '').trim().toLowerCase()}|${String(countryCode || '').toUpperCase()}`;
  const hit = CITY_COORDS[key];
  return hit ? { lat: hit[0], lng: hit[1], source: 'table' } : null;
}

let nominatimChain = Promise.resolve();

function waitForNominatimSlot() {
  // Serialise callers so concurrent listing creates still respect ~1 req/s.
  const job = nominatimChain.then(async () => {
    const elapsed = Date.now() - lastNominatimAt;
    const wait = Math.max(0, 1100 - elapsed);
    if (wait) await new Promise((resolve) => setTimeout(resolve, wait));
    lastNominatimAt = Date.now();
  });
  nominatimChain = job.catch(() => {});
  return job;
}

async function fromNominatim(city, countryName) {
  await waitForNominatimSlot();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6000);
  try {
    const query = new URLSearchParams({
      q: `${city}, ${countryName || ''}`,
      format: 'jsonv2',
      limit: '1',
      addressdetails: '0',
    });
    const response = await fetch(`https://nominatim.openstreetmap.org/search?${query}`, {
      headers: {
        'User-Agent': `HobbyShare/1.0 (+${env.appUrl})`,
        'Accept-Language': 'en',
      },
      signal: controller.signal,
    });
    if (!response.ok) return null;
    const results = await response.json().catch(() => []);
    const first = Array.isArray(results) ? results[0] : null;
    const lat = Number(first?.lat);
    const lng = Number(first?.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
    return { lat, lng, source: 'nominatim' };
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Resolves a city to approximate coordinates. Never throws: a missing
 * coordinate only means the listing is not shown on the map.
 */
export async function geocodeLocation(city, countryCode, countryName = '') {
  const trimmedCity = String(city || '').trim();
  if (!trimmedCity) return null;

  const key = `${trimmedCity.toLowerCase()}|${String(countryCode || '').toUpperCase()}`;
  if (cache.has(key)) return cache.get(key);

  const result = fromTable(trimmedCity, countryCode) || (await fromNominatim(trimmedCity, countryName));
  // Cache misses too: a typo should not trigger a new Nominatim request on every map load.
  cache.set(key, result || null);
  return result;
}

export { CITY_COORDS };
