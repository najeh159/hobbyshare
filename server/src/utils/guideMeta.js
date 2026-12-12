/**
 * Server-side metadata for the editorial guides. Keep this in sync with
 * client/src/content/guides.js; it exists so crawlers and link previews get a
 * real title and description without running the React app.
 */
export const GUIDE_META = [
  {
    slug: 'handover-checklist',
    title: 'The handover checklist: what to check before and after a rental',
    description:
      'A calm, practical walkthrough for pick-up and return, so both sides know what was agreed and nothing goes missing.',
  },
  {
    slug: 'rent-out-camera-gear-safely',
    title: 'How to rent out camera gear without losing your mind',
    description:
      'Practical habits for owners who share cameras, lenses and lighting: pricing, deposits, handover and honest listings.',
  },
  {
    slug: 'first-camping-trip-gear',
    title: 'Your first camping trip: what to rent and what to skip',
    description:
      'A beginner-friendly gear list that avoids buying a shed full of equipment before you know whether you enjoy sleeping outside.',
  },
  {
    slug: 'renting-a-guitar-for-a-weekend',
    title: 'Renting a guitar for a weekend: a practical guide',
    description:
      'How to choose the right instrument, what to check at handover, and how to return it in the same condition.',
  },
  {
    slug: 'how-hobbyshare-works',
    title: 'How HobbyShare works — and how it stays free',
    description:
      'A plain-language explanation of requests, messaging, payments, reviews and the choices behind the platform.',
  },
];

export function findGuideMeta(slug) {
  return GUIDE_META.find((guide) => guide.slug === slug) || null;
}
