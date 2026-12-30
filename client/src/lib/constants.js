export const CONTACT_EMAIL = 'najehzayoud573@gmail.com';

/**
 * Category values stay in English because they are stored in MongoDB and used
 * in query strings. Everything a member reads comes from `label` / `blurb`.
 */
export const CATEGORIES = [
  { value: 'Skateboarding', icon: 'footprints', label: 'Skateboarding', blurb: 'Explore your city' },
  { value: 'Music', icon: 'guitar', label: 'Music', blurb: 'Try something new' },
  { value: 'Photography', icon: 'camera', label: 'Photography', blurb: 'Capture your story' },
  { value: 'Camping & Outdoors', icon: 'tent', label: 'Camping & outdoors', blurb: 'Sleep under the stars' },
  { value: 'Sports', icon: 'trophy', label: 'Sports', blurb: 'Play and explore' },
  { value: 'Gaming', icon: 'gamepad', label: 'Gaming', blurb: 'Play for a week' },
  { value: 'Creative', icon: 'palette', label: 'Creative', blurb: 'Make something by hand' },
  { value: 'Cycling', icon: 'bike', label: 'Cycling', blurb: 'Go a little further' },
  { value: 'Water Sports', icon: 'waves', label: 'Water sports', blurb: 'Get out on the water' },
  { value: 'Fitness', icon: 'dumbbell', label: 'Fitness', blurb: 'Train at home' },
  { value: 'Tools & DIY', icon: 'wrench', label: 'Tools & DIY', blurb: 'Build and repair' },
  { value: 'Party & Events', icon: 'party-popper', label: 'Party & events', blurb: 'Make it a day to remember' },
  { value: 'Kids & Family', icon: 'puzzle', label: 'Kids & family', blurb: 'Have fun together' },
];

export const CATEGORY_VALUES = CATEGORIES.map((category) => category.value);

const CATEGORY_LABELS = Object.fromEntries(CATEGORIES.map((category) => [category.value, category.label]));

export function categoryLabel(value) {
  if (!value) return 'Everything';
  return CATEGORY_LABELS[value] || value;
}

export const CONDITIONS = ['New', 'Like new', 'Good', 'Fair'];

export const CONDITION_LABELS = {
  New: 'New',
  'Like new': 'Like new',
  Good: 'Good',
  Fair: 'Fair',
};

export function conditionLabel(value) {
  return CONDITION_LABELS[value] || value;
}

export const HANDOVER_CHECKLISTS = {
  owner: [
    { key: 'cleaned', label: 'The item is clean and ready to use' },
    { key: 'accessories', label: 'All accessories, keys, and chargers are included' },
    { key: 'condition', label: 'Photos of the current condition have been taken' },
    { key: 'instructions', label: 'Usage, safety, and return instructions were shared' },
  ],
  renter: [
    { key: 'inspected', label: 'I inspected the item at pickup' },
    { key: 'accessories', label: 'I checked that the accessories and charger are included' },
    { key: 'return', label: 'I know the return date, time, and location' },
  ],
};

export const CANCELLATION_POLICY = {
  summary: 'Free cancellation while a request is pending.',
  points: [
    'Pending request: cancel any time from your dashboard at no charge.',
    'Accepted request more than 48 hours before pickup: cancel for free. The owner is notified and the dates become available again.',
    'Accepted request less than 48 hours before pickup: you can still cancel, but please contact the owner first.',
    'The owner can cancel at any time, and you will be notified.',
    'HobbyShare does not process payments or hold deposits. Members arrange rental payments and deposits directly in cash.',
  ],
};

export const CURRENCIES = {
  EUR: { code: 'EUR', name: 'Euro', symbol: '€', rate: 1 },
};

export const CURRENCY_CODES = ['EUR'];

export const EUROPEAN_COUNTRY_CODES = [
  'AL', 'AD', 'AT', 'BY', 'BE', 'BA', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE',
  'GR', 'HU', 'IS', 'IE', 'IT', 'XK', 'LV', 'LI', 'LT', 'LU', 'MT', 'MD', 'MC', 'ME', 'NL',
  'MK', 'NO', 'PL', 'PT', 'RO', 'RU', 'SM', 'RS', 'SK', 'SI', 'ES', 'SE', 'CH', 'TR', 'UA',
  'GB', 'VA', 'AM', 'AZ', 'GE', 'KZ',
];

const regionNames = new Intl.DisplayNames(['en'], { type: 'region' });
const countryFlag = (code) =>
  [...code].map((letter) => String.fromCodePoint(letter.charCodeAt(0) + 127397)).join('');

export const COUNTRIES = EUROPEAN_COUNTRY_CODES
  .map((code) => ({
    code,
    name: code === 'XK' ? 'Kosovo' : regionNames.of(code),
    currency: 'EUR',
    flag: countryFlag(code),
  }))
  .sort((a, b) => a.name.localeCompare(b.name, 'en'));

export const COUNTRY_MAP = Object.fromEntries(COUNTRIES.map((country) => [country.code, country]));

export const getCountry = (code) => COUNTRY_MAP[code] || null;

export const CITY_SUGGESTIONS = ['Amsterdam', 'Berlin', 'Lisbon', 'London', 'Madrid', 'Paris', 'Rome'];

export const MAP_CENTER = [51.1657, 10.4515];
export const MAP_ZOOM = 4;

export const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest' },
  { value: 'price_asc', label: 'Price: low to high' },
  { value: 'price_desc', label: 'Price: high to low' },
  { value: 'popular', label: 'Most viewed' },
];

export const REPORT_REASONS = [
  'Prohibited or unsafe item',
  'Scam or fraud',
  'Misleading listing information',
  'Inappropriate content',
  'Harassment',
  'Spam',
  'Other',
];

export const LISTING_STATUSES = ['active', 'paused'];

export const POPULAR_SEARCHES = ['camera', 'bike', 'guitar', 'tent', 'PlayStation'];

export const BENEFITS = {
  renters: [
    'Try a hobby before buying expensive gear',
    'Rent for a weekend, a week, or a season',
    'Meet people nearby and share tips',
    'Clear prices in euros',
  ],
  owners: [
    'Earn from items sitting unused',
    'Set your price, available dates, and which requests to accept',
    'Manage messages and bookings in one place',
    'List an item in minutes with photos from your phone',
  ],
};
