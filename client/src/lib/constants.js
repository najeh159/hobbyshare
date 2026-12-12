export const CONTACT_EMAIL = 'najehzayoud581@gmail.com';

export const CATEGORIES = [
  { value: 'Skateboarding', icon: 'footprints', blurb: 'Cruise the city' },
  { value: 'Music', icon: 'guitar', blurb: 'Play something new' },
  { value: 'Photography', icon: 'camera', blurb: 'Shoot your story' },
  { value: 'Camping & Outdoors', icon: 'tent', blurb: 'Sleep under the stars' },
  { value: 'Sports', icon: 'trophy', blurb: 'Compete and explore' },
  { value: 'Gaming', icon: 'gamepad', blurb: 'Level up for a week' },
  { value: 'Creative', icon: 'palette', blurb: 'Make something real' },
  { value: 'Cycling', icon: 'bike', blurb: 'Ride further' },
  { value: 'Water Sports', icon: 'waves', blurb: 'Get on the water' },
  { value: 'Snow Sports', icon: 'snowflake', blurb: 'Chase the powder' },
  { value: 'Fitness', icon: 'dumbbell', blurb: 'Train at home' },
  { value: 'Tools & DIY', icon: 'wrench', blurb: 'Build and repair' },
  { value: 'Party & Events', icon: 'party-popper', blurb: 'Host something great' },
  { value: 'Kids & Family', icon: 'puzzle', blurb: 'Play together' },
];

export const CATEGORY_VALUES = CATEGORIES.map((category) => category.value);

export const CONDITIONS = ['New', 'Like new', 'Good', 'Fair'];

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

export const CANCELLATION_POLICY = {
  summary: 'Free cancellation while a request is pending.',
  points: [
    'Pending request: cancel any time from your dashboard at no cost.',
    'Accepted rental, more than 48 hours before pick-up: cancel free. The owner is notified and the dates reopen.',
    'Accepted rental, within 48 hours of pick-up: you can still cancel, but message the owner first so they are not left waiting.',
    'Owner cancellations: an owner can cancel at any time and you are notified immediately.',
    'HobbyShare does not process payments, hold deposits or provide insurance. Any rental fee or deposit is agreed directly with the owner and is not refunded by HobbyShare.',
  ],
};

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

export const COUNTRY_MAP = Object.fromEntries(COUNTRIES.map((c) => [c.code, c]));

export const getCountry = (code) => COUNTRY_MAP[code] || null;

export const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'price_asc', label: 'Lowest price' },
  { value: 'price_desc', label: 'Highest price' },
  { value: 'popular', label: 'Most viewed' },
];

export const REPORT_REASONS = [
  'Prohibited or unsafe item',
  'Scam or fraud',
  'Inaccurate listing',
  'Offensive content',
  'Harassment',
  'Spam',
  'Something else',
];

export const LISTING_STATUSES = ['active', 'paused'];

export const POPULAR_SEARCHES = ['Camera', 'Longboard', 'Guitar', 'Camping', 'PS5'];

export const BENEFITS = {
  renters: [
    'Try a hobby before investing in gear',
    'Rent for a weekend, a week or a season',
    'Meet local owners and get practical tips',
    'Transparent daily prices in your currency',
  ],
  owners: [
    'Turn idle equipment into extra income',
    'You set the price, dates and requests you accept',
    'Keep every conversation and booking in one place',
    'List in minutes with photos from your phone',
  ],
};
