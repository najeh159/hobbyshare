export const CONTACT_EMAIL = 'najehzayoud581@gmail.com';

/**
 * Category values stay in English because they are stored in MongoDB and used
 * in query strings. Everything a member reads comes from `label` / `blurb`.
 */
export const CATEGORIES = [
  { value: 'Skateboarding', icon: 'footprints', label: 'سكيت', blurb: 'تمشّى في المدينة' },
  { value: 'Music', icon: 'guitar', label: 'موسيقى', blurb: 'اعزف حاجة جديدة' },
  { value: 'Photography', icon: 'camera', label: 'تصوير', blurb: 'صوّر حكايتك' },
  { value: 'Camping & Outdoors', icon: 'tent', label: 'خيام وطبيعة', blurb: 'نعّس تحت النجوم' },
  { value: 'Sports', icon: 'trophy', label: 'رياضة', blurb: 'نافس واستكشف' },
  { value: 'Gaming', icon: 'gamepad', label: 'ألعاب', blurb: 'العب سيمانة' },
  { value: 'Creative', icon: 'palette', label: 'إبداع', blurb: 'اعمل حاجة بيديك' },
  { value: 'Cycling', icon: 'bike', label: 'بسكليت', blurb: 'امشِ أبعد' },
  { value: 'Water Sports', icon: 'waves', label: 'رياضات الماء', blurb: 'انزل للماء' },
  { value: 'Fitness', icon: 'dumbbell', label: 'لياقة', blurb: 'تمرّن في الدار' },
  { value: 'Tools & DIY', icon: 'wrench', label: 'أدوات وإصلاح', blurb: 'ابني وصلّح' },
  { value: 'Party & Events', icon: 'party-popper', label: 'حفلات ومناسبات', blurb: 'اعمل حفلة تتفكّر' },
  { value: 'Kids & Family', icon: 'puzzle', label: 'صغار وعايلة', blurb: 'العبوا مع بعضكم' },
];

export const CATEGORY_VALUES = CATEGORIES.map((category) => category.value);

const CATEGORY_LABELS = Object.fromEntries(CATEGORIES.map((category) => [category.value, category.label]));

export function categoryLabel(value) {
  if (!value) return 'كل الحوايج';
  return CATEGORY_LABELS[value] || value;
}

export const CONDITIONS = ['New', 'Like new', 'Good', 'Fair'];

export const CONDITION_LABELS = {
  New: 'جديد',
  'Like new': 'كالجديد',
  Good: 'مليح',
  Fair: 'مقبول',
};

export function conditionLabel(value) {
  return CONDITION_LABELS[value] || value;
}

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

export const CANCELLATION_POLICY = {
  summary: 'إلغاء مجاني ما دام الطلب مازال في الانتظار.',
  points: [
    'الطلب في الانتظار: تنجم تلغي وقت ما تحب من لوحتك، بلا ما تخلّص شي.',
    'الطلب مقبول وأكثر من 48 ساعة قبل الاستلام: تلغي مجانًا. صاحب الحاجة يتعلّم والتواريخ ترجع متاحة.',
    'الطلب مقبول وأقل من 48 ساعة قبل الاستلام: تنجم تلغي، أما كلّم صاحب الحاجة قبل باش ما يبقاش يستنّى.',
    'صاحب الحاجة ينجم يلغي وقت ما يحب، وانتَ تتعلّم بالوقت.',
    'HobbyShare ما ياخذش فلوس وما يحبسش ضمانات. الكراء والضمانة يتّفقوا كاش مباشرة بين الناس.',
  ],
};

export const CURRENCIES = {
  TND: { code: 'TND', name: 'دينار تونسي', symbol: 'د.ت', rate: 1 },
};

export const CURRENCY_CODES = Object.keys(CURRENCIES);

export const COUNTRIES = [{ code: 'TN', name: 'تونس', currency: 'TND', dial: '+216', flag: '🇹🇳' }];

export const COUNTRY_MAP = Object.fromEntries(COUNTRIES.map((country) => [country.code, country]));

export const getCountry = (code) => COUNTRY_MAP[code] || null;

export const CITY_SUGGESTIONS = [
  'جربة',
  'حمام سوق',
  'ميدون',
  'أجيم',
  'مدنين',
  'جرجيس',
  'قابس',
  'صفاقس',
  'سوسة',
  'المنستير',
  'المهدية',
  'القيروان',
  'نابل',
  'الحمامات',
  'تونس',
  'أريانة',
  'بن عروس',
  'منوبة',
  'بنزرت',
  'طبرقة',
];

export const MAP_CENTER = [33.8076, 10.8451];
export const MAP_ZOOM = 9;

export const SORT_OPTIONS = [
  { value: 'newest', label: 'الأحدث' },
  { value: 'price_asc', label: 'أرخص' },
  { value: 'price_desc', label: 'أغلى' },
  { value: 'popular', label: 'الأكثر مشاهدة' },
];

export const REPORT_REASONS = [
  'حاجة ممنوعة ولا ما فيهاش أمان',
  'نصب ولا احتيال',
  'الإعلان فيه معلومات غالطة',
  'محتوى يزعّج',
  'تحرّش',
  'سبام',
  'حاجة أخرى',
];

export const LISTING_STATUSES = ['active', 'paused'];

export const POPULAR_SEARCHES = ['كاميرا', 'بسكليت', 'ڨيتار', 'خيمة', 'بلايستيشن'];

export const BENEFITS = {
  renters: [
    'جرّب الهواية قبل ما تشري الحوايج الغالية',
    'كرّي لنهاية السيمانة، لجمعة ولا للموسم',
    'تعرّف على ناس من جهتك وتاخذ نصائح',
    'أسعار واضحة بالدينار التونسي',
  ],
  owners: [
    'حوّل الحوايج اللي راقدة لفلوس',
    'انتَ تحدّد السعر والتواريخ والطلبات اللي تقبل',
    'الرسائل والحجوزات الكل في بلاصة وحدة',
    'أضف إعلانك في دقائق بتصاور من تليفونك',
  ],
};
