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
  Skateboarding: 'سكيت',
  Music: 'موسيقى',
  Photography: 'تصوير',
  'Camping & Outdoors': 'خيام وطبيعة',
  Sports: 'رياضة',
  Gaming: 'ألعاب',
  Creative: 'إبداع',
  Cycling: 'بسكليت',
  'Water Sports': 'رياضات الماء',
  Fitness: 'لياقة',
  'Tools & DIY': 'أدوات وإصلاح',
  'Party & Events': 'حفلات ومناسبات',
  'Kids & Family': 'صغار وعايلة',
};

export function categoryLabel(value) {
  return CATEGORY_LABELS[value] || value || '';
}

export const CATEGORY_REQUEST_STATUSES = ['pending', 'approved', 'rejected'];

export const CONDITIONS = ['New', 'Like new', 'Good', 'Fair'];

/**
 * HobbyShare is a single-country marketplace: everything is priced in Tunisian
 * dinars and settled in cash between the two members. Keeping one currency
 * avoids pretending this is an international store.
 */
export const CURRENCIES = {
  TND: { code: 'TND', name: 'دينار تونسي', symbol: 'د.ت', rate: 1 },
};

export const CURRENCY_CODES = Object.keys(CURRENCIES);

export const COUNTRIES = [
  { code: 'TN', name: 'تونس', currency: 'TND', dial: '+216', flag: '🇹🇳' },
];

export const COUNTRY_CODES = COUNTRIES.map((c) => c.code);

export const BOOKING_STATUSES = ['pending', 'accepted', 'rejected', 'cancelled', 'completed'];

/**
 * Lightweight handover checklists. Each side ticks their own items; the result
 * is a shared record of what was agreed at pick-up and return, not a contract.
 */
export const HANDOVER_CHECKLISTS = {
  owner: [
    { key: 'cleaned', label: 'الحاجة منظّفة وواجدة للاستعمال' },
    { key: 'accessories', label: 'الملحقات والمفاتيح والشارجور الكل موجود' },
    { key: 'condition', label: 'تصاور للحالة الحالية تاخذت' },
    { key: 'instructions', label: 'شرح الاستعمال والسلامة والإرجاع تبعث' },
  ],
  renter: [
    { key: 'inspected', label: 'شفت الحاجة وقت الاستلام' },
    { key: 'accessories', label: 'تأكدت اللي الملحقات والشارجور موجودين' },
    { key: 'return', label: 'تعرف نهار ووقت ومكان الإرجاع' },
  ],
};

export const LISTING_STATUSES = ['active', 'paused'];

/**
 * Public marketplace scope. HobbyShare is Tunisia-only and priced in TND, so
 * legacy or malformed records from other markets stay invisible to visitors,
 * search engines, sitemaps and ad review.
 */
export const PUBLIC_LISTING_FILTER = Object.freeze({
  status: 'active',
  hidden: { $ne: true },
  currency: 'TND',
  'location.countryCode': 'TN',
});

export function isPublicListing(listing) {
  return Boolean(
    listing &&
      listing.status === 'active' &&
      listing.hidden !== true &&
      listing.currency === 'TND' &&
      listing.location?.countryCode === 'TN'
  );
}

export const REPORT_TARGET_TYPES = ['listing', 'user', 'review'];

export const REPORT_REASONS = [
  'حاجة ممنوعة ولا ما فيهاش أمان',
  'نصب ولا احتيال',
  'الإعلان فيه معلومات غالطة',
  'محتوى يزعّج',
  'تحرّش',
  'سبام',
  'حاجة أخرى',
];

export const REPORT_STATUSES = ['open', 'resolved', 'dismissed'];

/** `owner` is the single account that manages admins. `admin` is staff with scoped permissions. */
export const ROLES = ['user', 'admin', 'owner'];

export const ADMIN_PERMISSION_KEYS = ['stats', 'reports', 'members', 'categories', 'emails'];

export const ADMIN_PERMISSION_LABELS = {
  stats: 'أرقام عامة',
  reports: 'البلاغات وقرارات المراجعة',
  members: 'دليل الأعضاء',
  categories: 'طلبات الأنواع',
  emails: 'صندوق الإيميلات',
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
