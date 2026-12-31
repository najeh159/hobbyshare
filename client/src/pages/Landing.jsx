import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowUpLeft,
  BookOpen,
  CalendarDays,
  Check,
  Search,
  ShieldCheck,
  Sparkles,
  Clock,
} from 'lucide-react';
import SearchBar from '../components/listing/SearchBar.jsx';
import ListingCard from '../components/listing/ListingCard.jsx';
import ListingGrid from '../components/listing/ListingGrid.jsx';
import CategoryIcon from '../components/ui/CategoryIcon.jsx';
import ImageWithFallback from '../components/ui/ImageWithFallback.jsx';
import { buttonClass } from '../components/ui/Button.jsx';
import AdSlot from '../components/ads/AdSlot.jsx';
import { BENEFITS, POPULAR_SEARCHES } from '../lib/constants.js';
import { api } from '../lib/api.js';
import { useSeo, websiteJsonLd } from '../lib/seo.js';
import { useCategories } from '../context/CategoryContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { GUIDES } from '../content/guides.js';

const HERO_PHOTOS = {
  main: 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=1000&q=80',
  small: 'https://images.unsplash.com/photo-1510915361894-db8b60106cb1?auto=format&fit=crop&w=700&q=80',
};

const HOW_IT_WORKS = [
  {
    icon: Search,
    title: 'Find What You Love',
    text: 'Browse by type, city, and daily price. Each listing shows what’s included.',
  },
  {
    icon: CalendarDays,
    title: 'Select Dates',
    text: 'Specify the days and send a request. The owner confirms, and the dates are reserved in your name.',
  },
  {
    icon: Sparkles,
    title: 'Meet and Enjoy',
    text: 'Meet in a convenient location, enjoy the item, and return it when you’re done. No subscriptions, no storage.',
  },
];

export default function Landing() {
  const { categories } = useCategories();
  const { user } = useAuth();
  useSeo({
    title: 'HobbyShare — Rent Your Hobby from People Nearby',
    description:
      'Rent cameras, bicycles, guitars, camping gear, and more from people nearby across Europe. Prices are listed in euros.',
    image: HERO_PHOTOS.main,
    jsonLd: websiteJsonLd(),
  });
  const [featured, setFeatured] = useState([]);
  const [recent, setRecent] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    Promise.all([api.get('/listings?featured=true&limit=4'), api.get('/listings?sort=newest&limit=4')])
      .then(([featuredData, recentData]) => {
        if (!active) return;
        setFeatured(featuredData.listings);
        setRecent(recentData.listings);
      })
      .catch((loadError) => {
        if (active) setError(loadError.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute -right-40 top-24 h-72 w-72 rounded-full bg-lime/25 blur-3xl" />
        <div className="container-page relative grid items-center gap-14 py-12 lg:grid-cols-[1.05fr_0.95fr] lg:py-20">
          <div className="animate-fade-up">
            <span className="inline-flex items-center gap-2 rounded-full border border-line bg-white/70 px-3 py-1.5 text-[11px] font-semibold text-muted">
              <span className="h-1.5 w-1.5 rounded-full bg-lime-dark" />
              Peer-to-peer rentals · Across Europe
            </span>

            <h1 className="mt-6 max-w-[620px] text-balance font-display text-[clamp(2.6rem,6vw,4.6rem)] font-semibold leading-[1.08]">
              Your Next Hobby{' '}
              <span className="relative inline-block whitespace-nowrap">
                <span className="absolute inset-x-0 bottom-[0.08em] -z-10 h-[0.26em] -rotate-1 rounded-full bg-lime" />
                Starts Here.
              </span>
            </h1>

            <p className="mt-6 max-w-lg text-balance text-[16px] leading-7 text-muted sm:text-[17px]">
              Rent a camera, guitar, tent, and more from people near you — for the weekend, a project, or the whole season. Try more, own less.
            </p>

            <div className="mt-8 max-w-xl">
              <SearchBar />
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-muted">Most Searched:</span>
              {POPULAR_SEARCHES.map((term) => (
                <Link
                  key={term}
                  to={`/explore?q=${encodeURIComponent(term)}`}
                  className="rounded-full border border-line bg-white/60 px-3 py-1 text-xs font-medium text-ink/75 transition hover:border-ink/25 hover:text-ink"
                >
                  {term}
                </Link>
              ))}
            </div>

            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-xs text-muted">
              {['No Subscription Fees', 'In-Person Delivery', 'Flexible Dates'].map((item) => (
                <span key={item} className="inline-flex items-center gap-1.5">
                  <span className="grid h-4 w-4 place-items-center rounded-full bg-lime-soft">
                    <Check size={10} strokeWidth={3} />
                  </span>
                  {item}
                </span>
              ))}
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-[460px] pb-10 ps-4 lg:pb-6">
            <div className="pointer-events-none absolute -left-10 top-12 h-48 w-48 rounded-full bg-lime/50 blur-2xl" />
            <div className="relative -rotate-[1.5deg] overflow-hidden rounded-[2.5rem] border-4 border-white shadow-lift">
              <ImageWithFallback
                src={HERO_PHOTOS.main}
                alt="Camera available for rent on HobbyShare"
                className="aspect-[4/5] w-full object-cover"
                loading="eager"
                fetchPriority="high"
              />
              <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-ink/45 to-transparent" />
              <div className="absolute bottom-4 inset-x-4 flex items-center justify-between text-bone">
                <div>
                  <p className="text-[10px] text-bone/70">Items for Rent</p>
                  <p className="font-display text-base font-semibold">Camera</p>
                </div>
                <span className="rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-medium backdrop-blur">
                  Europe
                </span>
              </div>
            </div>

            <div className="absolute -bottom-2 -right-4 w-36 rotate-[4deg] overflow-hidden rounded-3xl border-4 border-white shadow-lift sm:w-44">
              <ImageWithFallback
                src={HERO_PHOTOS.small}
                alt="Guitar available for rent on HobbyShare"
                className="aspect-square w-full object-cover"
              />
            </div>

            <div className="absolute -left-2 top-16 rounded-2xl border border-line/70 bg-white/95 px-3.5 py-2.5 shadow-lift backdrop-blur animate-fade-up">
              <p className="text-[10px] text-muted">Transparent Pricing</p>
              <p className="mt-0.5 font-display text-base font-semibold">Prices in euros</p>
              <p className="mt-0.5 text-[10px] text-muted">Face-to-Face Delivery</p>
            </div>

            <div className="absolute bottom-10 left-0 flex items-center gap-2.5 rounded-2xl border border-line/70 bg-white/95 px-3.5 py-2.5 shadow-lift backdrop-blur">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-lime-soft text-ink">
                <ShieldCheck size={16} />
              </span>
              <div>
                <p className="text-[10px] text-muted">Owner Approval</p>
                <p className="mt-0.5 text-[11px] font-medium text-ink">Dates are reserved upon approval</p>
              </div>
            </div>
          </div>
        </div>

        <div className="container-page relative pb-8">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-line bg-white/60 px-5 py-4 text-xs text-muted sm:px-7">
            <span className="inline-flex items-center gap-2 font-medium text-ink">
              <ShieldCheck size={16} /> A Trust-Based Rental Market
            </span>
            <span className="hidden h-4 w-px bg-line sm:block" />
            <span>Approval required from the item owner</span>
            <span className="hidden h-4 w-px bg-line sm:block" />
            <span>Prices in euros</span>
            <span className="hidden h-4 w-px bg-line sm:block" />
            <span>Across supported European countries</span>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="container-page py-16 lg:py-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="eyebrow">Browse by Hobby</span>
            <h2 className="mt-2 font-display text-3xl font-semibold sm:text-4xl">
              Every Hobby Needs Something.
            </h2>
          </div>
          <Link
            to="/explore"
            className="inline-flex items-center gap-1.5 text-sm font-semibold underline-offset-4 hover:underline"
          >
            View All Items <ArrowUpLeft size={15} />
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7">
          {categories.map((category) => (
            <Link
              key={category.value}
              to={`/explore?category=${encodeURIComponent(category.value)}`}
              className="group flex flex-col justify-between gap-8 rounded-3xl border border-line bg-surface p-4 transition duration-300 hover:-translate-y-1 hover:border-ink/15 hover:shadow-soft"
            >
              <span className="grid h-11 w-11 place-items-center rounded-2xl bg-lime-soft text-ink transition group-hover:bg-lime">
                <CategoryIcon name={category.icon} size={20} />
              </span>
              <span>
                <span className="block text-sm font-semibold leading-snug">
                  {category.label || category.value}
                </span>
                <span className="mt-1 block text-[11px] text-muted">{category.blurb}</span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured */}
      <section className="container-page pb-16 lg:pb-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="eyebrow">Featured This Week</span>
            <h2 className="mt-2 font-display text-3xl font-semibold sm:text-4xl">
              Curated Items.
            </h2>
          </div>
          <Link
            to="/explore"
            className="inline-flex items-center gap-1.5 text-sm font-semibold underline-offset-4 hover:underline"
          >
            View All <ArrowLeft size={15} />
          </Link>
        </div>

        {error ? (
          <div className="mt-8 flex flex-col items-start justify-between gap-4 rounded-3xl border border-danger/20 bg-danger-soft/50 px-6 py-5 sm:flex-row sm:items-center">
            <p className="text-sm text-danger">{error}</p>
            <button type="button" onClick={() => setReloadKey((key) => key + 1)} className="btn btn-outline btn-sm">
              Try Again
            </button>
          </div>
        ) : loading ? (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="h-80 animate-pulse rounded-3xl bg-line/60" />
            ))}
          </div>
        ) : featured.length ? (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {featured.map((listing) => (
              <ListingCard key={listing.id} listing={listing} />
            ))}
          </div>
        ) : (
          <LaunchNotice />
        )}
      </section>

      {/* How it works */}
      <section id="how-it-works" className="scroll-mt-24 bg-ink py-20 text-bone lg:py-24">
        <div className="container-page">
          <div className="max-w-2xl">
            <span className="eyebrow text-bone/50">How HobbyShare Works</span>
            <h2 className="mt-3 text-balance font-display text-3xl font-semibold sm:text-5xl">
              Three Steps from Curiosity to Saturday Plan.
            </h2>
            <p className="mt-4 max-w-lg text-sm leading-6 text-bone/60">
              No apps to install, no personal info required. Just chat with the item owner and arrange a meet-up.
            </p>
          </div>

          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {HOW_IT_WORKS.map((step, index) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.title}
                  className="rounded-3xl border border-white/10 bg-white/[0.04] p-6 transition hover:border-lime/30 hover:bg-white/[0.06]"
                >
                  <div className="flex items-center justify-between">
                    <span className="grid h-11 w-11 place-items-center rounded-2xl bg-lime text-ink">
                      <Icon size={20} />
                    </span>
                    <span className="font-display text-3xl font-semibold text-white/20">0{index + 1}</span>
                  </div>
                  <h3 className="mt-6 font-display text-xl font-semibold">{step.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-bone/60">{step.text}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Recently listed */}
      <section className="container-page py-16 lg:py-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="eyebrow">New on the Shelf</span>
            <h2 className="mt-2 font-display text-3xl font-semibold sm:text-4xl">
              Recently Added.
            </h2>
          </div>
          <Link
            to="/explore?sort=newest"
            className="inline-flex items-center gap-1.5 text-sm font-semibold underline-offset-4 hover:underline"
          >
            See What's New <ArrowLeft size={15} />
          </Link>
        </div>

        <div className="mt-8">
          {loading ? (
            <ListingGrid loading skeletonCount={4} />
          ) : recent.length ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {recent.map((listing) => (
                <ListingCard key={listing.id} listing={listing} />
              ))}
            </div>
          ) : (
            <LaunchNotice />
          )}
        </div>
      </section>

      {/* Benefits */}
      <section className="container-page pb-16 lg:pb-24">
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-4xl border border-line bg-surface p-7 sm:p-9">
            <span className="eyebrow">For Renters</span>
            <h3 className="mt-3 font-display text-3xl font-semibold">Try Before You Buy.</h3>
            <p className="mt-3 max-w-md text-sm leading-6 text-muted">
              Experiment with a new hobby without spending a lot on expensive gear. Rent exactly what you need, when you need it.
            </p>
            <ul className="mt-6 space-y-3">
              {BENEFITS.renters.map((benefit) => (
                <li key={benefit} className="flex items-start gap-3 text-sm">
                  <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-lime-soft">
                    <Check size={11} strokeWidth={3} />
                  </span>
                  {benefit}
                </li>
              ))}
            </ul>
            <Link to="/explore" className={buttonClass('dark', 'md', 'mt-7')}>
              View Items <ArrowLeft size={16} />
            </Link>
          </div>

          <div className="relative overflow-hidden rounded-4xl bg-lime p-7 text-ink sm:p-9">
            <div className="pointer-events-none absolute -left-16 -top-16 h-48 w-48 rounded-full bg-white/30 blur-2xl" />
            <span className="eyebrow text-ink/60">For Item Owners</span>
            <h3 className="mt-3 font-display text-3xl font-semibold">
              Let Your Items Earn for You.
            </h3>
            <p className="mt-3 max-w-md text-sm leading-6 text-ink/70">
              Your camera, tent, or unused equipment can help someone start a hobby — and earn you money in between uses.
            </p>
            <ul className="mt-6 space-y-3">
              {BENEFITS.owners.map((benefit) => (
                <li key={benefit} className="flex items-start gap-3 text-sm">
                  <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-ink text-lime">
                    <Check size={11} strokeWidth={3} />
                  </span>
                  {benefit}
                </li>
              ))}
            </ul>
            <Link to={user ? '/create-listing' : '/signup'} className={buttonClass('dark', 'md', 'mt-7')}>
              List Your Items <ArrowLeft size={16} />
            </Link>
          </div>
        </div>
      </section>

      {/* Trust */}
      <section className="container-page pb-16 lg:pb-24">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="eyebrow">How It Works</span>
            <h2 className="mt-2 font-display text-3xl font-semibold sm:text-4xl">
              Based on Real Deliveries.
            </h2>
          </div>
          <p className="max-w-sm text-xs leading-5 text-muted">
            Market rules that protect both parties in every rental.
          </p>
        </div>

        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {[
            {
              icon: Search,
              title: 'Local by Nature',
              body: 'Browse by city, see item availability, and discuss details directly with the owner.',
            },
            {
              icon: CalendarDays,
              title: 'Reserved Dates',
              body: 'Each rental day is accounted for, accepted bookings block the calendar, and conflicting requests are automatically declined.',
            },
            {
              icon: ShieldCheck,
              title: 'Customary Accounting',
              body: 'Ratings are unlocked only after a complete rental, and reported content is reviewed by a person with a valid reason and the option to contest.',
            },
          ].map((card) => (
            <div key={card.title} className="flex flex-col rounded-3xl border border-line bg-surface p-6">
              <card.icon size={22} className="text-lime-dark" />
              <h3 className="mt-4 font-display text-lg font-semibold">{card.title}</h3>
              <p className="mt-2 flex-1 text-sm leading-6 text-ink/75">{card.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Guides */}
      <section className="container-page pb-16 lg:pb-24">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-xl">
            <span className="eyebrow">Rental Guides</span>
            <h2 className="mt-2 font-display text-3xl font-semibold sm:text-4xl">
              Read Before You Rent.
            </h2>
            <p className="mt-3 text-sm leading-6 text-muted">
              Practical tips on delivery, cash payment, item care, and choosing between buying and renting.
            </p>
          </div>
          <Link
            to="/guides"
            className="inline-flex items-center gap-1.5 text-sm font-semibold underline-offset-4 hover:underline"
          >
            All Guides <ArrowLeft size={15} />
          </Link>
        </div>

        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {GUIDES.slice(0, 3).map((guide) => (
            <Link
              key={guide.slug}
              to={`/guides/${guide.slug}`}
              className="group flex flex-col rounded-3xl border border-line bg-surface p-5 transition duration-300 hover:-translate-y-0.5 hover:shadow-lift"
            >
              <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-lime-soft px-2.5 py-1 text-[10px] font-semibold text-ink">
                <BookOpen size={11} /> {guide.category}
              </span>
              <h3 className="mt-4 font-display text-lg font-semibold leading-snug group-hover:underline">
                {guide.title}
              </h3>
              <p className="mt-2 flex-1 text-[13px] leading-6 text-muted">{guide.description}</p>
              <div className="mt-4 flex items-center justify-between border-t border-line/70 pt-3 text-[11px] text-muted">
                <span className="inline-flex items-center gap-1">
                  <Clock size={12} /> {guide.readMinutes} minutes read
                </span>
                <ArrowLeft size={14} className="transition group-hover:-translate-x-0.5" />
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* One below-the-fold ad unit, only requested for visitors in supported European countries. */}
      <section className="container-page pb-6">
        <AdSlot className="mx-auto max-w-4xl" />
      </section>

      {/* CTA */}
      <section className="container-page pb-20">
        <div className="relative overflow-hidden rounded-4xl bg-ink px-7 py-12 text-bone sm:px-12 sm:py-16">
          <div className="pointer-events-none absolute -left-20 -top-24 h-72 w-72 rounded-full bg-lime/20 blur-3xl" />
          <div className="relative flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-end">
            <div className="max-w-2xl">
              <span className="eyebrow text-bone/50">Available Anytime</span>
              <h2 className="mt-3 text-balance font-display text-4xl font-semibold sm:text-5xl">
                Your Closet is Full. Your Next Hobby is Missing.
              </h2>
              <p className="mt-4 max-w-lg text-sm leading-6 text-bone/60">
                Check what's available near you today, or turn your unused items into a new rental listing.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link to="/explore" className={buttonClass('primary', 'lg')}>
                View Items <ArrowLeft size={17} />
              </Link>
              <Link
                to={user ? '/create-listing' : '/signup'}
                className="btn btn-lg border border-white/20 text-bone transition hover:bg-white/10"
              >
                List Your Items
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

function LaunchNotice() {
  return (
    <div className="mt-8 flex flex-col items-start justify-between gap-5 rounded-3xl border border-line bg-surface px-6 py-7 sm:flex-row sm:items-center">
      <div className="max-w-xl">
        <p className="font-display text-lg font-semibold">
          No listings published yet.
        </p>
        <p className="mt-1 text-sm leading-6 text-muted">
          Be the first to share hobby gear in your area. If you have a camera, guitar, tent, or unused equipment, create an account and publish your first listing for free.
        </p>
      </div>
      <div className="flex shrink-0 flex-wrap gap-2">
        <Link to="/signup" className={buttonClass('dark', 'sm')}>
          Publish a Listing
        </Link>
        <Link to="/guides" className={buttonClass('outline', 'sm')}>
          Rental Guides
        </Link>
      </div>
    </div>
  );
}
