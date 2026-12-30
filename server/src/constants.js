export const CATEGORIES = [
  'Skateboarding',
  'Music',
  'Photography',
  'Camping & Outdoors',
  'Sports',
  'Gaming',
  'Creative',
  'Cycling',
  'Water Sports',
  'Fitness',
  'Tools & DIY',
  'Party & Events',
  'Kids & Family',
];

export const CATEGORY_LABELS = {
  Skateboarding: 'Skateboarding',
  Music: 'Music',
  Photography: 'Photography',
  'Camping & Outdoors': 'Camping & outdoors',
  Sports: 'Sports',
  Gaming: 'Gaming',
  Creative: 'Creative',
  Cycling: 'Cycling',
  'Water Sports': 'Water sports',
  Fitness: 'Fitness',
  'Tools & DIY': 'Tools & DIY',
  'Party & Events': 'Party & events',
  'Kids & Family': 'Kids & family',
};

export function categoryLabel(value) {
  return CATEGORY_LABELS[value] || value || '';
}

export const CATEGORY_REQUEST_STATUSES = ['pending', 'approved', 'rejected'];

export const CONDITIONS = ['New', 'Like new', 'Good', 'Fair'];

export const CURRENCIES = {
  EUR: { code: 'EUR', name: 'Euro', symbol: '€', rate: 1 },
  // Retained only to read existing records; new listings and profile preferences are EUR-only.
  TND: { code: 'TND', name: 'Tunisian dinar (legacy)', symbol: 'TND', rate: 1 },
};

export const CURRENCY_CODES = ['EUR'];

export const EUROPEAN_COUNTRY_CODES = [
  'AL', 'AD', 'AT', 'BY', 'BE', 'BA', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE',
  'GR', 'HU', 'IS', 'IE', 'IT', 'XK', 'LV', 'LI', 'LT', 'LU', 'MT', 'MD', 'MC', 'ME', 'NL',
  'MK', 'NO', 'PL', 'PT', 'RO', 'RU', 'SM', 'RS', 'SK', 'SI', 'ES', 'SE', 'CH', 'TR', 'UA',
  'GB', 'VA', 'AM', 'AZ', 'GE', 'KZ',
];

const regionNames = new Intl.DisplayNames(['en'], { type: 'region' });
export const COUNTRIES = EUROPEAN_COUNTRY_CODES
  .map((code) => ({
    code,
    name: code === 'XK' ? 'Kosovo' : regionNames.of(code),
    currency: 'EUR',
  }))
  .sort((a, b) => a.name.localeCompare(b.name, 'en'));

export const COUNTRY_CODES = COUNTRIES.map((c) => c.code);

export const BOOKING_STATUSES = ['pending', 'accepted', 'rejected', 'cancelled', 'completed'];

/**
 * Lightweight handover checklists. Each side ticks their own items; the result
 * is a shared record of what was agreed at pick-up and return, not a contract.
 */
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

export const LISTING_STATUSES = ['active', 'paused'];

/**
 * Public marketplace listings use EUR and a country in the geographic-Europe allowlist.
 */
export const PUBLIC_LISTING_FILTER = Object.freeze({
  status: 'active',
  hidden: { $ne: true },
  currency: 'EUR',
  'location.countryCode': { $in: EUROPEAN_COUNTRY_CODES },
});

export function isPublicListing(listing) {
  return Boolean(
    listing &&
      listing.status === 'active' &&
      listing.hidden !== true &&
      listing.currency === 'EUR' &&
      EUROPEAN_COUNTRY_CODES.includes(listing.location?.countryCode)
  );
}

export const REPORT_TARGET_TYPES = ['listing', 'user', 'review'];

export const REPORT_REASONS = [
  'Prohibited or unsafe item',
  'Scam or fraud',
  'Misleading listing information',
  'Inappropriate content',
  'Harassment',
  'Spam',
  'Other',
];

export const REPORT_STATUSES = ['open', 'resolved', 'dismissed'];

/** `owner` is the single account that manages admins. `admin` is staff with scoped permissions. */
export const ROLES = ['user', 'admin', 'owner'];

export const ADMIN_PERMISSION_KEYS = ['stats', 'reports', 'members', 'categories', 'emails'];

export const ADMIN_PERMISSION_LABELS = {
  stats: 'Overview statistics',
  reports: 'Reports and moderation decisions',
  members: 'Member directory',
  categories: 'Category requests',
  emails: 'Email inbox',
};

export function defaultAdminPermissions() {
  return Object.fromEntries(ADMIN_PERMISSION_KEYS.map((key) => [key, true]));
}

export function findCountry(code) {
  if (!code) return null;
  return COUNTRIES.find((c) => c.code === String(code).toUpperCase()) || null;
}

export function isValidCurrency(code) {
  return Boolean(CURRENCIES[code]);
}
