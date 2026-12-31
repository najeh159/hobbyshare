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
    title: 'Handover Checklist: What to Check Before and After Renting',
    description:
      'A simple and practical checklist for handing over and returning items, so both parties know what was agreed upon and nothing gets lost.',
  },
  {
    slug: 'rent-out-camera-gear-safely',
    updated: '2026-12-12',
    readMinutes: 6,
    title: 'How to Rent Out Camera Gear Without Losing Your Mind',
    description:
      'Practical habits for gear owners renting out cameras, lenses, and lights: pricing, insurance, handover, and honest listings.',
  },
  {
    slug: 'first-camping-trip-gear',
    updated: '2026-12-10',
    readMinutes: 5,
    title: 'First Camping Trip: What to Rent and What to Skip',
    description:
      'A simple starter list to avoid buying a whole closet of gear before knowing if you even like sleeping outdoors.',
  },
  {
    slug: 'renting-a-guitar-for-a-weekend',
    updated: '2026-12-08',
    readMinutes: 4,
    title: 'Renting a Guitar for the Weekend: A Practical Guide',
    description:
      'How to choose the right instrument, what to check at handover, and how to return it in the same condition.',
  },
  {
    slug: 'how-hobbyshare-works',
    updated: '2026-12-14',
    readMinutes: 4,
    title: 'How HobbyShare Works — And How It Stays Free',
    description:
      'A clear explanation of the requests, messaging, payments, reviews, and choices behind the platform.',
  },
  {
    slug: 'camera-rental-europe',
    updated: '2026-12-15',
    readMinutes: 6,
    title: 'Renting a Camera: What to Take and What to Check',
    description:
      'A practical guide to choosing the right camera and lens, checking the kit at handover, and protecting it from sand and sun.',
  },
  {
    slug: 'beach-day-gear-checklist',
    updated: '2026-12-15',
    readMinutes: 5,
    title: 'Beach Day: What to Rent Instead of Buy',
    description:
      'A practical checklist for a day at the beach: sun protection, water toys, photography, and cleaning before return.',
  },
  {
    slug: 'party-event-gear-checklist',
    updated: '2026-12-15',
    readMinutes: 5,
    title: 'Party or Event: Gear to Rent and Save Money',
    description:
      'How to prepare for a wedding, birthday, or small event with rented gear: sound, lighting, tables, photography, and return.',
  },
  {
    slug: 'buy-or-rent-hobby-gear',
    updated: '2026-12-15',
    readMinutes: 5,
    title: 'Buy or Rent? A Clear Calculation Before You Pay',
    description:
      'A simple way to calculate usage, maintenance, and storage before deciding to buy or rent hobby gear.',
  },
];

export function findGuideMeta(slug) {
  return GUIDE_META.find((guide) => guide.slug === slug) || null;
}
