import { env } from '../config/env.js';

/**
 * Coordinates for the Tunisian cities that appear in seed data and the cities
 * members actually type. A local table keeps listing creation instant and
 * avoids hammering the public Nominatim service. Unknown cities fall back to
 * Nominatim, still scoped to Tunisia by the caller.
 */
const CITY_COORDS = {
  // Djerba and the south-east, where HobbyShare starts.
  'جربة|TN': [33.8076, 10.8451],
  'حمام سوق|TN': [33.8756, 10.8576],
  'ميدون|TN': [33.8083, 10.9939],
  'أجيم|TN': [33.7236, 10.7472],
  'جرجيس|TN': [33.5039, 11.1122],
  'مدنين|TN': [33.3549, 10.5055],
  'بنقردان|TN': [33.1376, 11.2155],
  'دوز|TN': [33.4570, 9.0270],
  'قبلي|TN': [33.7044, 8.9690],
  'توزر|TN': [33.9197, 8.1335],
  'قابس|TN': [33.8815, 10.0982],
  'تطاوين|TN': [32.9211, 10.4518],
  // Coast and the north.
  'صفاقس|TN': [34.7406, 10.7603],
  'سوسة|TN': [35.8256, 10.6360],
  'المنستير|TN': [35.7643, 10.8113],
  'المهدية|TN': [35.5047, 11.0622],
  'القيروان|TN': [35.6781, 10.0963],
  'نابل|TN': [36.4513, 10.7357],
  'الحمامات|TN': [36.4000, 10.6167],
  'تونس|TN': [36.8065, 10.1815],
  'أريانة|TN': [36.8665, 10.1647],
  'بن عروس|TN': [36.7531, 10.2189],
  'منوبة|TN': [36.8101, 10.0863],
  'بنزرت|TN': [37.2744, 9.8739],
  'طبرقة|TN': [36.9544, 8.7581],
  'باجة|TN': [36.7256, 9.1817],
  'جندوبة|TN': [36.5011, 8.7803],
  'الكاف|TN': [36.1742, 8.7049],
  'سليانة|TN': [36.0842, 9.3708],
  'زغوان|TN': [36.4029, 10.1429],
  'سيدي بوزيد|TN': [35.0382, 9.4849],
  'القصرين|TN': [35.1676, 8.8365],
  // Latin spellings, for members who type French or English.
  'djerba|TN': [33.8076, 10.8451],
  'houmt souk|TN': [33.8756, 10.8576],
  'midoun|TN': [33.8083, 10.9939],
  'ajim|TN': [33.7236, 10.7472],
  'zarzis|TN': [33.5039, 11.1122],
  'medenine|TN': [33.3549, 10.5055],
  'ben gardane|TN': [33.1376, 11.2155],
  'douz|TN': [33.4570, 9.0270],
  'kebili|TN': [33.7044, 8.9690],
  'tozeur|TN': [33.9197, 8.1335],
  'gabes|TN': [33.8815, 10.0982],
  'tataouine|TN': [32.9211, 10.4518],
  'sfax|TN': [34.7406, 10.7603],
  'sousse|TN': [35.8256, 10.6360],
  'monastir|TN': [35.7643, 10.8113],
  'mahdia|TN': [35.5047, 11.0622],
  'kairouan|TN': [35.6781, 10.0963],
  'nabeul|TN': [36.4513, 10.7357],
  'hammamet|TN': [36.4000, 10.6167],
  'tunis|TN': [36.8065, 10.1815],
  'ariana|TN': [36.8665, 10.1647],
  'ben arous|TN': [36.7531, 10.2189],
  'manouba|TN': [36.8101, 10.0863],
  'bizerte|TN': [37.2744, 9.8739],
  'tabarka|TN': [36.9544, 8.7581],
  'beja|TN': [36.7256, 9.1817],
  'jendouba|TN': [36.5011, 8.7803],
  'le kef|TN': [36.1742, 8.7049],
  'siliana|TN': [36.0842, 9.3708],
  'zaghouan|TN': [36.4029, 10.1429],
  'sidi bouzid|TN': [35.0382, 9.4849],
  'kasserine|TN': [35.1676, 8.8365],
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
        'Accept-Language': 'ar,fr;q=0.9,en;q=0.8',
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
