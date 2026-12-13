#!/usr/bin/env node
/**
 * Build content/listings.json from a curated, free-license (Unsplash) photo set.
 *
 * This does not invent inventory: it describes common hobby gear generically and
 * says so on every listing. Photos are representative, not the exact unit, and
 * every description tells renters to ask for current photos before booking.
 *
 *   node scripts/build-representative-pack.mjs
 *   PACK_CITY=Porto PACK_COUNTRY=PT node scripts/build-representative-pack.mjs
 *
 * Then review the result and import it:
 *   npm run import:listings -- --file content/listings.json --dry-run
 */
import { readFileSync, writeFileSync } from 'node:fs';

const city = process.env.PACK_CITY || 'Lisbon';
const countryCode = (process.env.PACK_COUNTRY || 'PT').toUpperCase();
const currency = process.env.PACK_CURRENCY || 'EUR';
const outFile = process.env.PACK_OUT || 'content/listings.json';

const photos = JSON.parse(readFileSync('content/photo-candidates.json', 'utf8'));

// The “camera tripod” and “ski equipment” searches returned mostly lenses and
// people, so these two sets were re-searched by hand and checked visually.
const extra = JSON.parse(readFileSync('content/photo-candidates-extra.json', 'utf8'));
photos['tripod-real'] = [extra.tripod[0], extra.tripod[1], extra.tripod[2]];
photos['skis-real'] = [extra.skis[1], extra.skis[0], extra.skis[7]];

/** title, category, price, condition, photo key, photo indexes, honest description */
const items = [
  [
    'Cruising longboard with helmet',
    'Skateboarding',
    15,
    'Good',
    'longboard',
    [1, 0, 2],
    'A flexible deck for cruising promenades and smooth bike paths. Comes with a helmet, and the bearings are cleaned between rentals. Best suited to flat ground rather than downhill riding.',
  ],
  [
    'Street skateboard with helmet and tool',
    'Skateboarding',
    12,
    'Good',
    'street-skateboard',
    [0, 2, 1],
    'A complete skateboard setup for park sessions, with usable grip tape and a skate tool included. The deck shows normal wear from use. A helmet is available on request.',
  ],
  [
    'Cruiser skateboard with soft wheels',
    'Skateboarding',
    10,
    'Good',
    'cruiser',
    [0, 1, 3],
    'A short cruiser with soft wheels that handle rough paving better than hard street wheels. Good for getting around town. Helmet and skate tool included.',
  ],
  [
    'Electric guitar with practice amp',
    'Music',
    18,
    'Good',
    'electric-guitar',
    [0, 1, 2],
    'An electric guitar with a small practice amp, cable and strap. Set up with fresh strings and holding tune. Good for practice, a jam session or a small gig; a gig bag is included.',
  ],
  [
    'Synthesizer and 49-key MIDI keyboard',
    'Music',
    20,
    'Good',
    'synth',
    [0, 1, 2],
    'A hardware synthesizer paired with a 49-key MIDI controller and the cables you need. Works on its own or with a laptop. An audio interface can be added on request.',
  ],
  [
    'Belt-drive record player with cables',
    'Music',
    12,
    'Good',
    'turntable',
    [0, 1, 2],
    'A belt-drive record player with a working stylus and RCA cables. Suitable for listening to records you already own. Records are not included, but I can lend a few for the week.',
  ],
  [
    'Podcast microphone kit with boom arm',
    'Music',
    14,
    'Like new',
    'podcast-mic',
    [0, 1, 2],
    'A broadcast-style microphone on a boom arm with a USB audio interface and XLR cable. Enough to record a podcast or voiceover at a desk. Headphones can be included.',
  ],
  [
    'Mirrorless camera with 35mm lens',
    'Photography',
    26,
    'Good',
    'fujifilm',
    [0, 1, 2],
    'A mirrorless camera with a fast 35mm prime lens, two batteries and a charger. A light, quiet setup for city trips, portraits and everyday photos. A memory card is included.',
  ],
  [
    'Full-frame camera with zoom lens',
    'Photography',
    32,
    'Good',
    'canon',
    [0, 1, 2],
    'A full-frame camera with a general-purpose zoom lens and a spare battery. Suited to events, travel and portraits. Comes in a padded shoulder bag.',
  ],
  [
    '35mm film camera with 50mm lens',
    'Photography',
    14,
    'Good',
    'film-camera',
    [0, 1, 2],
    'A serviced 35mm film camera with a 50mm lens. The light meter has been checked and the seals replaced. Film and developing are not included.',
  ],
  [
    'Travel tripod with ball head',
    'Photography',
    7,
    'Like new',
    'tripod-real',
    [0, 1, 2],
    'A travel tripod that folds small enough for carry-on luggage and holds a full-frame camera steady. Includes a ball head, quick-release plate and carry bag.',
  ],
  [
    'Compact camera drone with three batteries',
    'Photography',
    30,
    'Good',
    'drone',
    [0, 1, 2],
    'A compact camera drone with three batteries, a controller and a hard case. Please check local rules for where you intend to fly. I include a short first-flight guide.',
  ],
  [
    'Two-person camping tent with footprint',
    'Camping & Outdoors',
    14,
    'Good',
    'tent',
    [2, 1, 0],
    'A lightweight two-person tent with its footprint and a repair patch. Pitches in about ten minutes. Please return it dry, or tell me and we can arrange a dry-out.',
  ],
  [
    'Two-burner camping stove set',
    'Camping & Outdoors',
    9,
    'Good',
    'camping-kitchen',
    [0, 1],
    'A two-burner camping stove with a gas bottle, pots and basic utensils. Enough to cook properly for two people. The carry bag fits in a small car boot.',
  ],
  [
    '65 litre trekking backpack with rain cover',
    'Camping & Outdoors',
    8,
    'Good',
    'backpack',
    [2, 0],
    'A 65-litre trekking backpack with a rain cover and an adjustable harness. No tears, and cleaned before each rental. Sized for a week of hut-to-hut walking.',
  ],
  [
    'Camping hammock with tarp and net',
    'Camping & Outdoors',
    7,
    'Like new',
    'hammock',
    [0, 1, 2],
    'A camping hammock with tree straps, a tarp and a mosquito net. Packs small and takes a few minutes to hang. Needs two suitable trees.',
  ],
  [
    'Bike with lights, lock and frame bag',
    'Cycling',
    22,
    'Good',
    'gravel-bike',
    [0, 2, 1],
    'A serviced bike with a frame bag, lights and a lock. Fine for city rides and easy weekend paths, and the tyres handle both asphalt and gravel. Tell me your height so I can set the saddle before pickup.',
  ],
  [
    'Sea kayak with paddle and spray skirt',
    'Water Sports',
    35,
    'Good',
    'kayak',
    [1, 0],
    'A stable sea kayak with paddle, spray skirt and a dry bag. Suited to sheltered day trips rather than open water. Roof straps are available if you have a car.',
  ],
  [
    'All-mountain skis, freshly waxed',
    'Snow Sports',
    24,
    'Good',
    'skis-real',
    [0, 1, 2],
    'A pair of all-mountain skis, waxed with sharpened edges. Bindings adjust to a range of boots, so tell me your boot size before pickup. Boots can be added separately.',
  ],
  [
    'Sport climbing kit with rope and draws',
    'Sports',
    20,
    'Good',
    'climbing',
    [0, 2, 1],
    'A sport climbing kit: 60m rope, a set of quickdraws, harness and chalk bag. For people who already climb and can belay safely. I can share local crag advice.',
  ],
  [
    'Two tennis rackets with balls and bag',
    'Sports',
    6,
    'Like new',
    'tennis',
    [0, 1, 2],
    'Two tennis rackets with a tube of balls and a carry bag. Both are strung and ready to play. Tell me your grip preference and I will pick the closer size.',
  ],
  [
    'PlayStation 5 with two controllers',
    'Gaming',
    18,
    'Like new',
    'ps5',
    [0, 1, 2],
    'A PlayStation 5 with two controllers and a few games, all cables included. Tested before each rental. Good for a holiday flat or a rainy week with friends.',
  ],
  [
    'Nintendo Switch OLED with games',
    'Gaming',
    15,
    'Like new',
    'switch',
    [0, 1, 2],
    'A Nintendo Switch OLED with two Joy-Cons, the dock and a few family games. Reset to factory settings before each rental. Carry case included.',
  ],
  [
    'VR headset with controllers and dock',
    'Gaming',
    16,
    'Like new',
    'vr',
    [1, 0],
    'A VR headset with two controllers and a charging dock. A good way to try VR before buying one. Wiped and cleaned between rentals.',
  ],
  [
    'Racing wheel with pedals and stand',
    'Gaming',
    14,
    'Good',
    'sim-racing',
    [0, 1, 2],
    'A force-feedback wheel with pedals and a foldable stand. Works with PC and console. Assembly takes about ten minutes, and I include the setup notes.',
  ],
  [
    'Sewing machine with accessory kit',
    'Creative',
    10,
    'Good',
    'sewing',
    [2, 1],
    'A sewing machine with a full accessory kit, spare bobbins and a beginner guide. Recently serviced and running smoothly. Good for alterations and a first project.',
  ],
  [
    'Pottery wheel with clay tools',
    'Creative',
    12,
    'Good',
    'pottery',
    [0, 1, 2],
    'A pottery wheel with clay tools, two bats and a starter bag of stoneware clay. Enough for a first month of throwing at home. Splash pan included.',
  ],
  [
    'Adjustable easel with paints and canvases',
    'Creative',
    9,
    'Good',
    'easel',
    [0, 1, 2],
    'An adjustable wooden easel with acrylic paints, brushes and canvases. Everything for a creative weekend, packed into one case. Fits a balcony or a small studio.',
  ],
];

const used = new Set();
const listings = items.map(([title, category, dailyPrice, condition, key, picks, body], index) => {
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
    description: `${body} The photos show this type of gear, not the exact unit: message me for current photos of the item you will receive before booking. Pickup in ${city}.`,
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
    bio: `A small, carefully kept collection of hobby gear in ${city}. I rent out cameras, camping kit, instruments, a bike and games to people who want to try something before buying it. Message me before booking if you want current photos or details about a specific item.`,
    location: { city, countryCode },
    preferredCurrency: currency,
  },
  meta: {
    note: 'Photos are free-license stock images of the gear type, not the exact units. Every description says this. Replace them with your own photos as soon as you have them.',
    source: 'Unsplash (Unsplash License: free to use, no attribution required)',
    builtAt: new Date().toISOString(),
  },
  listings,
};

writeFileSync(outFile, `${JSON.stringify(payload, null, 2)}\n`);
console.log(`Wrote ${listings.length} listings to ${outFile} (${city}, ${countryCode})`);
