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
  'Snow Sports',
  'Fitness',
  'Tools & DIY',
  'Party & Events',
  'Kids & Family',
];

export const CATEGORY_REQUEST_STATUSES = ['pending', 'approved', 'rejected'];

export const CONDITIONS = ['New', 'Like new', 'Good', 'Fair'];

/**
 * Indicative FX rates relative to EUR (1 EUR = rate units).
 * In a production build this table would be refreshed from a rates provider.
 */
export const CURRENCIES = {
  EUR: { code: 'EUR', name: 'Euro', symbol: '€', rate: 1 },
  GBP: { code: 'GBP', name: 'British pound', symbol: '£', rate: 0.84 },
  CHF: { code: 'CHF', name: 'Swiss franc', symbol: 'CHF', rate: 0.93 },
  SEK: { code: 'SEK', name: 'Swedish krona', symbol: 'kr', rate: 11.0 },
  NOK: { code: 'NOK', name: 'Norwegian krone', symbol: 'kr', rate: 11.7 },
  DKK: { code: 'DKK', name: 'Danish krone', symbol: 'kr', rate: 7.46 },
  PLN: { code: 'PLN', name: 'Polish złoty', symbol: 'zł', rate: 4.3 },
  CZK: { code: 'CZK', name: 'Czech koruna', symbol: 'Kč', rate: 25.2 },
  HUF: { code: 'HUF', name: 'Hungarian forint', symbol: 'Ft', rate: 400 },
  RON: { code: 'RON', name: 'Romanian leu', symbol: 'lei', rate: 4.97 },
};

export const CURRENCY_CODES = Object.keys(CURRENCIES);

export const COUNTRIES = [
  { code: 'NL', name: 'Netherlands', currency: 'EUR', dial: '+31', flag: '🇳🇱' },
  { code: 'BE', name: 'Belgium', currency: 'EUR', dial: '+32', flag: '🇧🇪' },
  { code: 'DE', name: 'Germany', currency: 'EUR', dial: '+49', flag: '🇩🇪' },
  { code: 'FR', name: 'France', currency: 'EUR', dial: '+33', flag: '🇫🇷' },
  { code: 'ES', name: 'Spain', currency: 'EUR', dial: '+34', flag: '🇪🇸' },
  { code: 'PT', name: 'Portugal', currency: 'EUR', dial: '+351', flag: '🇵🇹' },
  { code: 'IT', name: 'Italy', currency: 'EUR', dial: '+39', flag: '🇮🇹' },
  { code: 'IE', name: 'Ireland', currency: 'EUR', dial: '+353', flag: '🇮🇪' },
  { code: 'AT', name: 'Austria', currency: 'EUR', dial: '+43', flag: '🇦🇹' },
  { code: 'LU', name: 'Luxembourg', currency: 'EUR', dial: '+352', flag: '🇱🇺' },
  { code: 'FI', name: 'Finland', currency: 'EUR', dial: '+358', flag: '🇫🇮' },
  { code: 'GR', name: 'Greece', currency: 'EUR', dial: '+30', flag: '🇬🇷' },
  { code: 'SI', name: 'Slovenia', currency: 'EUR', dial: '+386', flag: '🇸🇮' },
  { code: 'HR', name: 'Croatia', currency: 'EUR', dial: '+385', flag: '🇭🇷' },
  { code: 'EE', name: 'Estonia', currency: 'EUR', dial: '+372', flag: '🇪🇪' },
  { code: 'LV', name: 'Latvia', currency: 'EUR', dial: '+371', flag: '🇱🇻' },
  { code: 'LT', name: 'Lithuania', currency: 'EUR', dial: '+370', flag: '🇱🇹' },
  { code: 'SK', name: 'Slovakia', currency: 'EUR', dial: '+421', flag: '🇸🇰' },
  { code: 'GB', name: 'United Kingdom', currency: 'GBP', dial: '+44', flag: '🇬🇧' },
  { code: 'CH', name: 'Switzerland', currency: 'CHF', dial: '+41', flag: '🇨🇭' },
  { code: 'SE', name: 'Sweden', currency: 'SEK', dial: '+46', flag: '🇸🇪' },
  { code: 'NO', name: 'Norway', currency: 'NOK', dial: '+47', flag: '🇳🇴' },
  { code: 'DK', name: 'Denmark', currency: 'DKK', dial: '+45', flag: '🇩🇰' },
  { code: 'PL', name: 'Poland', currency: 'PLN', dial: '+48', flag: '🇵🇱' },
  { code: 'CZ', name: 'Czechia', currency: 'CZK', dial: '+420', flag: '🇨🇿' },
  { code: 'HU', name: 'Hungary', currency: 'HUF', dial: '+36', flag: '🇭🇺' },
  { code: 'RO', name: 'Romania', currency: 'RON', dial: '+40', flag: '🇷🇴' },
];

export const COUNTRY_CODES = COUNTRIES.map((c) => c.code);

export const BOOKING_STATUSES = ['pending', 'accepted', 'rejected', 'cancelled', 'completed'];

/**
 * Lightweight handover checklists. Each side ticks their own items; the result
 * is a shared record of what was agreed at pick-up and return, not a contract.
 */
export const HANDOVER_CHECKLISTS = {
  owner: [
    { key: 'cleaned', label: 'Item cleaned and ready to use' },
    { key: 'accessories', label: 'All accessories, keys and chargers packed' },
    { key: 'condition', label: 'Photos of the current condition taken' },
    { key: 'instructions', label: 'Usage, safety and return notes shared' },
  ],
  renter: [
    { key: 'inspected', label: 'Inspected the item at pick-up' },
    { key: 'accessories', label: 'Checked accessories and charger are included' },
    { key: 'return', label: 'Knows the return date, time and place' },
  ],
};

export const LISTING_STATUSES = ['active', 'paused'];

export const REPORT_TARGET_TYPES = ['listing', 'user', 'review'];

export const REPORT_REASONS = [
  'Prohibited or unsafe item',
  'Scam or fraud',
  'Inaccurate listing',
  'Offensive content',
  'Harassment',
  'Spam',
  'Something else',
];

export const REPORT_STATUSES = ['open', 'resolved', 'dismissed'];

/** `owner` is the single account that manages admins. `admin` is staff with scoped permissions. */
export const ROLES = ['user', 'admin', 'owner'];

export const ADMIN_PERMISSION_KEYS = ['stats', 'reports', 'members', 'categories', 'emails'];

export const ADMIN_PERMISSION_LABELS = {
  stats: 'Overview numbers',
  reports: 'Report queue and moderation actions',
  members: 'Member directory',
  categories: 'Category requests',
  emails: 'Email outbox',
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
