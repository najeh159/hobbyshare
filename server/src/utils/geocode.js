import { env } from '../config/env.js';

/**
 * Coordinates for European cities members actually type. A local table keeps
 * listing creation instant and avoids hammering the public Nominatim service.
 * Unknown cities fall back to Nominatim, scoped by the listing's country.
 */
const CITY_COORDS = {
  // Portugal and Spain
  'lisbon|PT': [38.7223, -9.1393],
  'porto|PT': [41.1579, -8.6291],
  'braga|PT': [41.5518, -8.4202],
  'faro|PT': [37.0194, -7.9304],
  'madrid|ES': [40.4168, -3.7038],
  'barcelona|ES': [41.3874, 2.1686],
  'valencia|ES': [39.4699, -0.3763],
  'seville|ES': [37.3891, -5.9845],
  'bilbao|ES': [43.263, -2.9349],
  // France and Belgium / Netherlands / Luxembourg
  'paris|FR': [48.8566, 2.3522],
  'lyon|FR': [45.764, 4.8357],
  'marseille|FR': [43.2965, 5.3698],
  'bordeaux|FR': [44.8378, -0.5792],
  'nantes|FR': [47.2184, -1.5536],
  'lille|FR': [50.6292, 3.0573],
  'toulouse|FR': [43.6047, 1.4442],
  'nice|FR': [43.7102, 7.262],
  'strasbourg|FR': [48.5734, 7.7521],
  'brussels|BE': [50.8503, 4.3517],
  'antwerp|BE': [51.2194, 4.4025],
  'ghent|BE': [51.0543, 4.7174],
  'amsterdam|NL': [52.3676, 4.9041],
  'rotterdam|NL': [51.9244, 4.4777],
  'utrecht|NL': [52.0907, 5.1214],
  'eindhoven|NL': [51.4416, 5.4694],
  'the hague|NL': [52.0705, 4.3007],
  'luxembourg|LU': [49.6117, 6.13],
  // Germany, Austria, Switzerland
  'berlin|DE': [52.52, 13.405],
  'munich|DE': [48.1351, 11.582],
  'hamburg|DE': [53.5511, 9.9937],
  'cologne|DE': [50.9375, 6.9603],
  'frankfurt|DE': [50.1109, 8.6821],
  'stuttgart|DE': [48.7758, 9.1829],
  'dresden|DE': [51.0504, 13.7373],
  'leipzig|DE': [51.3397, 12.3731],
  'vienna|AT': [48.2082, 16.3738],
  'salzburg|AT': [47.8095, 13.055],
  'graz|AT': [47.0707, 15.4395],
  'innsbruck|AT': [47.2692, 11.4041],
  'zurich|CH': [47.3769, 8.5417],
  'geneva|CH': [46.2044, 6.1432],
  'bern|CH': [46.948, 7.4474],
  'basel|CH': [47.5596, 7.5886],
  // Italy
  'rome|IT': [41.9028, 12.4964],
  'milan|IT': [45.4642, 9.19],
  'naples|IT': [40.8518, 14.2681],
  'turin|IT': [45.0703, 7.6869],
  'florence|IT': [43.7696, 11.2558],
  'venice|IT': [45.4408, 12.3155],
  'bologna|IT': [44.4949, 11.3426],
  // Central and Eastern Europe
  'prague|CZ': [50.0755, 14.4378],
  'warsaw|PL': [52.2297, 21.0122],
  'krakow|PL': [50.0647, 19.945],
  'gdansk|PL': [54.352, 18.6466],
  'wroclaw|PL': [51.1079, 17.0385],
  'poznan|PL': [52.4064, 16.9252],
  'budapest|HU': [47.4979, 19.0402],
  'bratislava|SK': [48.1486, 17.1077],
  'bucharest|RO': [44.4268, 26.1025],
  'sofia|BG': [42.6977, 23.3219],
  'zagreb|HR': [45.815, 15.9819],
  'ljubljana|SI': [46.0569, 14.4456],
  'belgrade|RS': [44.8125, 20.4612],
  'athens|GR': [37.9838, 23.7275],
  'thessaloniki|GR': [40.6401, 22.9444],
  'istanbul|TR': [41.0082, 28.9784],
  'ankara|TR': [39.9208, 32.8541],
  // Nordics, British Isles, Ireland
  'stockholm|SE': [59.3293, 18.0686],
  'gothenburg|SE': [57.7089, 11.9746],
  'copenhagen|DK': [55.6761, 12.5683],
  'aarhus|DK': [56.1629, 10.2039],
  'oslo|NO': [59.9139, 10.7522],
  'bergen|NO': [60.3913, 5.3221],
  'helsinki|FI': [60.1699, 24.9384],
  'tampere|FI': [61.4978, 23.7608],
  'reykjavik|IS': [64.1466, -21.9426],
  'london|GB': [51.5074, -0.1278],
  'manchester|GB': [53.4808, -2.2426],
  'birmingham|GB': [52.4862, -1.8904],
  'edinburgh|GB': [55.9533, -3.1883],
  'glasgow|GB': [55.8601, -4.2518],
  'leeds|GB': [53.8008, -1.5491],
  'bristol|GB': [51.4545, -2.5879],
  'dublin|IE': [53.3498, -6.2603],
  'cork|IE': [51.8985, -8.4706],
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
        'Accept-Language': 'en;q=0.9',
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
