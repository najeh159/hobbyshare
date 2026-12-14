/**
 * Server-side metadata for the editorial guides. Keep this in sync with
 * client/src/content/guides.js; it exists so crawlers and link previews get a
 * real title and description without running the React app.
 */
export const GUIDE_META = [
  {
    slug: 'handover-checklist',
    title: 'قائمة التسليم: شنوّة تشوف قبل وبعد الكراء',
    description:
      'طريقة بسيطة وعملية للتسليم والإرجاع، باش الطرفين يعرفو شنوّة اتّفقو عليه وما يضيعش حتى شي.',
  },
  {
    slug: 'rent-out-camera-gear-safely',
    title: 'كيفاش تكرّي كاميرا بلا ما تخسر راسك',
    description:
      'عادات عملية لأصحاب الحوايج اللي يشاركو كاميرات، عدسات وإضاءة: السعر، الضمانة، التسليم والإعلانات الصادقة.',
  },
  {
    slug: 'first-camping-trip-gear',
    title: 'أول خرجة خيمة: شنوّة تكرّي وشنوّة تتجاوز',
    description:
      'قائمة بداية بسيطة تمنعك تشري خزانة كاملة قبل ما تعرف إذا تحب تنعّس برّا أصلاً.',
  },
  {
    slug: 'renting-a-guitar-for-a-weekend',
    title: 'تكرّي ڨيتار لنهاية سيمانة: دليل عملي',
    description:
      'كيفاش تختار الآلة المناسبة، شنوّة تفحص وقت التسليم، وكيفاش ترجّعها في نفس الحالة.',
  },
  {
    slug: 'how-hobbyshare-works',
    title: 'كيفاش يخدم HobbyShare — وكيفاش يبقى مجاني',
    description:
      'شرح بلغة واضحة للطلبات، الرسائل، الدفع، التقييمات والاختيارات وراء المنصّة.',
  },
];

export function findGuideMeta(slug) {
  return GUIDE_META.find((guide) => guide.slug === slug) || null;
}
