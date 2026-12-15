#!/usr/bin/env node
/**
 * Build content/listings.json from a curated, free-license (Unsplash) photo set.
 *
 * This does not invent inventory: it describes common hobby gear generically in
 * Tunisian Derja and says on every listing that the photos are representative,
 * not the exact unit. Every description tells renters to ask for current photos
 * before booking.
 *
 *   node scripts/build-representative-pack.mjs
 *   PACK_CITY=مدنين PACK_COUNTRY=TN node scripts/build-representative-pack.mjs
 *
 * Then review the result and import it:
 *   npm run import:listings -- --file content/listings.json --dry-run
 */
import { readFileSync, writeFileSync } from 'node:fs';

const city = process.env.PACK_CITY || 'جربة';
const countryCode = (process.env.PACK_COUNTRY || 'TN').toUpperCase();
const currency = process.env.PACK_CURRENCY || 'TND';
const outFile = process.env.PACK_OUT || 'content/listings.json';

const photos = JSON.parse(readFileSync('content/photo-candidates.json', 'utf8'));

// The “camera tripod” search returned mostly lenses and people, so this set
// was re-searched by hand and checked visually.
const extra = JSON.parse(readFileSync('content/photo-candidates-extra.json', 'utf8'));
photos['tripod-real'] = [extra.tripod[0], extra.tripod[1], extra.tripod[2]];

/** title, category, price, condition, photo key, photo indexes, honest Derja description */
const items = [
  [
    'لونغ بورد للتنقّل مع خوذة',
    'Skateboarding',
    50,
    'Good',
    'longboard',
    [1, 0, 2],
    'لونغ بورد مرن مليح للتنقّل في الكورنيش والطرق الممهّدة. يجي مع خوذة، والرولمات يتنظّفو بين الكراءات. مناسب للأرض المستوية أكثر من التلال.',
  ],
  [
    'سكيت بورد للبارك مع خوذة وأدوات',
    'Skateboarding',
    40,
    'Good',
    'street-skateboard',
    [0, 2, 1],
    'سكيت بورد كامل لجلسات البارك، مع قريبتيب صالح للاستعمال وأدوات ربط. الديك فيه استعمال عادي. الخوذة متوفرة إذا طلبتها.',
  ],
  [
    'سكيت بورد صغير برولمات طرية',
    'Skateboarding',
    35,
    'Good',
    'cruiser',
    [0, 1, 3],
    'سكيت بورد قصير برولمات طرية تمشي مليح على الطرق الخشنة أكثر من الرولمات القاسية. مليح للتنقّل في المدينة. مع خوذة وأدوات.',
  ],
  [
    'ڨيتار كهربائية مع أمبلي صغير',
    'Music',
    65,
    'Good',
    'electric-guitar',
    [0, 1, 2],
    'ڨيتار كهربائية مع أمبلي صغير للتمرين، كابل وحزام. معمولة للتمرين ولا جلسة مع الصحاب ولا حفلة صغيرة، والشنطة داخلين معاها.',
  ],
  [
    'سينثيزور مع كيبورد MIDI 49 مفتاح',
    'Music',
    75,
    'Good',
    'synth',
    [0, 1, 2],
    'سينثيزور هاردوير مع كيبورد MIDI فيه 49 مفتاح والكابلات اللي يلزم. يخدم وحدو ولا مع لابتوب. إذا تحب نزيدو كارت صوت، قولّي.',
  ],
  [
    'بلاتين دوارات مع كابلات RCA',
    'Music',
    45,
    'Good',
    'turntable',
    [0, 1, 2],
    'بلاتين دوارات belt-drive مع إبرة خدّامة وكابلات RCA. تقدر تسمع بيه الديسكات اللي عندك. الديسكات ماشي داخلين، أما ننجم نسلّفك شوية منهم للسيمانة.',
  ],
  [
    'كيت مايكرو للبودكاست مع دراع',
    'Music',
    55,
    'Like new',
    'podcast-mic',
    [0, 1, 2],
    'مايكرو من نوع اللي يتستعمل في التسجيل مع دراع وكابل XLR وكارت صوت USB. يكفي لتسجيل بودكاست ولا فويس أوفر. الكاسك ننجم نزيدو إذا لزّم.',
  ],
  [
    'كاميرا ميرورليس مع عدسة 35mm',
    'Photography',
    90,
    'Good',
    'fujifilm',
    [0, 1, 2],
    'كاميرا ميرورليس مع عدسة 35mm سريعة، زوز بطاريات وشارجور. خفيفة وهادية للتصوير في المدينة، البورتريه والتصاور اليومية. كارط ذاكرة داخل معاها.',
  ],
  [
    'كاميرا فول فريم مع عدسة زوم',
    'Photography',
    115,
    'Good',
    'canon',
    [0, 1, 2],
    'كاميرا فول فريم مع عدسة زوم للاستعمال العام وبطارية احتياطية. مناسبة للأعراس، السفر والبورتريه. تجي في شنطة مبطّنة.',
  ],
  [
    'كاميرا أفلام 35mm مع عدسة 50mm',
    'Photography',
    50,
    'Good',
    'film-camera',
    [0, 1, 2],
    'كاميرا أفلام 35mm مع عدسة 50mm. الفيلم والتحميض ماشي داخلين. مناسبة لمن يحب يجرّب التصوير بالفيلم.',
  ],
  [
    'تريبود للسفر مع راس بيضاوي',
    'Photography',
    25,
    'Like new',
    'tripod-real',
    [0, 1, 2],
    'تريبود يتبعّى صغير ويمشي في الشنطة، ويثبّت كاميرا فول فريم بلا اهتزاز. مع راس بيضاوي، بلاطة سريعة وشنطة حمل.',
  ],
  [
    'درون صغيرة مع ثلاث بطاريات',
    'Photography',
    105,
    'Good',
    'drone',
    [0, 1, 2],
    'درون صغيرة للتصوير مع ثلاث بطاريات، ريموت وعلبة صلبة. قبل ما تطير، تأكّد من القواعد المحلية للمنطقة اللي باش تصوّر فيها. نعطيك إرشاد بسيط لأول طيران.',
  ],
  [
    'خيمة لزوز أشخاص مع أرضية',
    'Camping & Outdoors',
    50,
    'Good',
    'tent',
    [2, 1, 0],
    'خيمة خفيفة لزوز أشخاص مع أرضية خاصة ورقعة تصليح. تتركّب في حوالي عشر دقايق. رجّعها ناشفة، ولا قولّي إذا ما قدرتش ونرتّبو كيفاش تنشف.',
  ],
  [
    'طابونة تخييم بزوز نيران',
    'Camping & Outdoors',
    30,
    'Good',
    'camping-kitchen',
    [0, 1],
    'طابونة تخييم بزوز نيران مع قارورة غاز، طناجر وأدوات أساسية. تكفي لتنضيج الأكل لزوز أشخاص. شنطة الحمل تدخل في صندوق كرهبة صغير.',
  ],
  [
    'ساك ظهر 65 لتر مع غطاء مطر',
    'Camping & Outdoors',
    30,
    'Good',
    'backpack',
    [2, 0],
    'ساك ظهر للترحال سعة 65 لتر مع غطاء مطر وحزام قابل للتعديل. بلا خروق، ويتنظّف قبل كل كراء. يكفي لخرجة سيمانة.',
  ],
  [
    'هامّاك للتخييم مع تارب وناموسية',
    'Camping & Outdoors',
    25,
    'Like new',
    'hammock',
    [0, 1, 2],
    'هامّاك للتخييم مع أحزمة الشجر، تارب وناموسية. يتبعّى صغير ويتركّب في دقايق. يحتاج زوز شجر مناسبين.',
  ],
  [
    'بسكليت مع ضو، قفل وشنطة',
    'Cycling',
    75,
    'Good',
    'gravel-bike',
    [0, 2, 1],
    'بسكليت مرتّب مع شنطة في الإطار، ضو وقفل. مليح للتنقّل في المدينة وطرق نهاية السيمانة، والعجلات تمشي على الإسفلت والحصى. قولّي طولك باش نعدّل الكرسي قبل التسليم.',
  ],
  [
    'كاياك بحر مع مجداف وتنورة',
    'Water Sports',
    120,
    'Good',
    'kayak',
    [1, 0],
    'كاياك بحر ثابت مع مجداف، تنورة رشّ وكيس مقاوم للماء. مناسب للخرجات النهارية في المياه الهادية أكثر من البحر العميق. إذا عندك كرهبة، نعطيك أحزمة السقف.',
  ],
  [
    'كيت تسلّق رياضيّ مع حبل وQuickdraws',
    'Sports',
    70,
    'Good',
    'climbing',
    [0, 2, 1],
    'كيت تسلّق رياضيّ: حبل 60 متر، طقم Quickdraws، تسخيرة وكيس مغنيزيا. للناس اللي يعرفو يتسلّقو ويتأمّنو. ننجم نعطيك نصائح على البلاصات القريبة.',
  ],
  [
    'زوز مضارب تينيس مع كورشات وشنطة',
    'Sports',
    20,
    'Like new',
    'tennis',
    [0, 1, 2],
    'زوز مضارب تينيس مع علبة كورشات وشنطة حمل. المضارب مشدودة وواجدة للّعب. قولّي إذا تحب مقاس كبير ولا صغير.',
  ],
  [
    'بلايستيشن 5 مع زوز مانيت',
    'Gaming',
    60,
    'Like new',
    'ps5',
    [0, 1, 2],
    'بلايستيشن 5 مع زوز مانيت وشوية ألعاب والكابلات الكل. يتجرّب قبل كل كراء. مليح للعطلة مع الصحاب ولا سيمانة مطر.',
  ],
  [
    'نينتندو سويتش OLED مع ألعاب',
    'Gaming',
    50,
    'Like new',
    'switch',
    [0, 1, 2],
    'نينتندو سويتش OLED مع زوز Joy-Con، الدوك وشوية ألعاب عايلية. يتصفّر قبل كل كراء. الشنطة داخلين.',
  ],
  [
    'كاسك VR مع مانيات وقاعدة شحن',
    'Gaming',
    55,
    'Like new',
    'vr',
    [1, 0],
    'كاسك VR مع زوز مانيات وقاعدة شحن. فرصة باش تجرّب الـVR قبل ما تشريه. يتنظّف ويتعقّم بين الكراءات.',
  ],
  [
    'ستيرين سباق مع بدالات وستاند',
    'Gaming',
    50,
    'Good',
    'sim-racing',
    [0, 1, 2],
    'ستيرين سباق بـ force feedback مع بدالات وستاند يتطوّى. يخدم مع PC والكونسول. التركيب ياخذ حوالي عشر دقايق، ونعطيك ملاحظات الإعداد.',
  ],
  [
    'ماكينة خياطة مع طقم إكسسوارات',
    'Creative',
    35,
    'Good',
    'sewing',
    [2, 1],
    'ماكينة خياطة مع طقم إكسسوارات كامل، مكبات احتياطية ودليل للمبتدئين. مرتّبة وتخدم مليح. مناسبة للترقيع وأول مشروع خياطة.',
  ],
  [
    'عجلة خزف مع أدوات وطين',
    'Creative',
    40,
    'Good',
    'pottery',
    [0, 1, 2],
    'عجلة خزف مع أدوات، زوز بلاطات وكيس طين أولي. تكفي لأول شهر تعليم في الدار. الحوض الصغير داخل.',
  ],
  [
    'إيزيل قابل للتعديل مع ألوان وكانفاس',
    'Creative',
    30,
    'Good',
    'easel',
    [0, 1, 2],
    'إيزيل خشب قابل للتعديل مع ألوان أكريليك، فراشي وكانفاس. كل شي لخرجة إبداعية في عطلة، في شنطة وحدة. يتعدّى في البلكون ولا الاستوديو الصغير.',
  ],
];

const DISCLOSURE =
  'التصاور تبيّن نوع الحاجة، ماشي الوحدة بالضبط: كلّمني باش نبعتلك تصاور الحالية للحاجة اللي باش تستلمها قبل الحجز.';

const used = new Set();
const listings = items.map(([title, category, dailyPrice, condition, key, picks, body]) => {
  const pool = photos[key];
  if (!Array.isArray(pool) || !pool.length) throw new Error(`No photos for “${key}”`);

  const images = picks.map((pick) => {
    const base = pool[pick];
    if (!base) throw new Error(`Missing photo ${key}#${pick}`);
    if (used.has(base)) throw new Error(`Photo reused between listings: ${key}#${pick}`);
    used.add(base);
    return `${base}?auto=format&fit=crop&w=1400&q=80`;
  });

  return {
    title,
    description: `${body} ${DISCLOSURE} التسليم في ${city}.`,
    category,
    dailyPrice,
    currency,
    condition,
    location: { city, countryCode },
    images,
  };
});

const payload = {
  profile: {
    name: process.env.PACK_NAME || 'najeh',
    bio: `هواياتي وحوايج صحابي في ${city} ومدنين: كاميرات، تجهيزات تخييم، آلات موسيقى، ألعاب وبسكليت. نكريوها للناس اللي تحب تجرّب قبل ما تشري. التصاور توضّح نوع الحاجة؛ اسألني على تصاور الحالية للحاجة اللي باش تستلمها قبل الحجز.`,
    location: { city, countryCode },
    preferredCurrency: currency,
  },
  meta: {
    note: 'Photos are free-license stock images of the gear type, not the exact units. Every description says this in Derja. Replace them with your own photos as soon as you have them.',
    source: 'Unsplash (Unsplash License: free to use, no attribution required)',
    builtAt: new Date().toISOString(),
  },
  listings,
};

writeFileSync(outFile, `${JSON.stringify(payload, null, 2)}\n`);
console.log(`Wrote ${listings.length} listings to ${outFile} (${city}, ${countryCode})`);
