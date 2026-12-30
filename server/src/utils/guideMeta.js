/**
 * Server-side metadata for the editorial guides. Keep this in sync with
 * client/src/content/guides.js; it exists so crawlers and link previews get a
 * real title and description without running the React app.
 */
export const GUIDE_META = [
  {
    slug: 'handover-checklist',
    updated: '2026-12-14',
    readMinutes: 5,
    title: 'قائمة التسليم: شنوّة تشوف قبل وبعد الكراء',
    description:
      'طريقة بسيطة وعملية للتسليم والإرجاع، باش الطرفين يعرفو شنوّة اتّفقو عليه وما يضيعش حتى شي.',
  },
  {
    slug: 'rent-out-camera-gear-safely',
    updated: '2026-12-12',
    readMinutes: 6,
    title: 'كيفاش تكرّي كاميرا بلا ما تخسر راسك',
    description:
      'عادات عملية لأصحاب الحوايج اللي يشاركو كاميرات، عدسات وإضاءة: السعر، الضمانة، التسليم والإعلانات الصادقة.',
  },
  {
    slug: 'first-camping-trip-gear',
    updated: '2026-12-10',
    readMinutes: 5,
    title: 'أول خرجة خيمة: شنوّة تكرّي وشنوّة تتجاوز',
    description:
      'قائمة بداية بسيطة تمنعك تشري خزانة كاملة قبل ما تعرف إذا تحب تنعّس برّا أصلاً.',
  },
  {
    slug: 'renting-a-guitar-for-a-weekend',
    updated: '2026-12-08',
    readMinutes: 4,
    title: 'تكرّي ڨيتار لنهاية سيمانة: دليل عملي',
    description:
      'كيفاش تختار الآلة المناسبة، شنوّة تفحص وقت التسليم، وكيفاش ترجّعها في نفس الحالة.',
  },
  {
    slug: 'how-hobbyshare-works',
    updated: '2026-12-14',
    readMinutes: 4,
    title: 'كيفاش يخدم HobbyShare — وكيفاش يبقى مجاني',
    description:
      'شرح بلغة واضحة للطلبات، الرسائل، الدفع، التقييمات والاختيارات وراء المنصّة.',
  },
  {
    slug: 'camera-rental-djerba',
    updated: '2026-12-15',
    readMinutes: 6,
    title: 'كراء كاميرا في جربة: شنوّة تاخذ وشنوّة تتأكّد منّو',
    description:
      'دليل عملي باش تختار الكاميرا والعدسة المناسبة، تفحص الكيت وقت التسليم وتحافظ عليه في الرمل والشمس.',
  },
  {
    slug: 'beach-day-gear-checklist',
    updated: '2026-12-15',
    readMinutes: 5,
    title: 'نهار في البحر: شنوّة تكرّي بدل ما تشري',
    description:
      'قائمة تجهيزات عملية لنهار في البحر: حماية من الشمس، ألعاب الماء، التصوير والتنظيف قبل الإرجاع.',
  },
  {
    slug: 'party-event-gear-checklist',
    updated: '2026-12-15',
    readMinutes: 5,
    title: 'حفلة ولا مناسبة: تجهيزات تكرّيها وتوفّر فلوس',
    description:
      'كيفاش تجهّز عرس، عيد ميلاد ولا حفلة صغيرة بتجهيزات مكراة: الصوت، الضو، الطاولات، التصوير والإرجاع.',
  },
  {
    slug: 'buy-or-rent-hobby-gear',
    updated: '2026-12-15',
    readMinutes: 5,
    title: 'تشري ولا تكرّي؟ حساب صريح قبل ما تخلّص',
    description:
      'طريقة بسيطة تحسب بيها عدد الاستعمالات، الصيانة والتخزين قبل ما تقرّر تشري حاجة هواية ولا تكتريها.',
  },
];

export function findGuideMeta(slug) {
  return GUIDE_META.find((guide) => guide.slug === slug) || null;
}
