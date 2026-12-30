import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, BookOpen, CalendarDays, Clock } from 'lucide-react';
import { buttonClass } from '../components/ui/Button.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import AdSlot from '../components/ads/AdSlot.jsx';
import { guideJsonLd, useSeo } from '../lib/seo.js';
import { formatDate } from '../lib/dates.js';
import { useAuth } from '../context/AuthContext.jsx';
import { GUIDES, findGuide } from '../content/guides.js';

function guidesIndexJsonLd() {
  const origin = window.location.origin;
  const url = `${origin}/guides`;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        name: 'Guides · HobbyShare',
        description: 'Practical guides for renting, sharing, and caring for hobby items.',
        url,
        inLanguage: 'en',
        isPartOf: { '@type': 'WebSite', name: 'HobbyShare', url: origin },
      },
      {
        '@type': 'ItemList',
        itemListElement: GUIDES.map((item, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          name: item.title,
          url: `${origin}/guides/${item.slug}`,
        })),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: origin },
          { '@type': 'ListItem', position: 2, name: 'Guides', item: url },
        ],
      },
    ],
  };
}

export default function Guides() {
  const { slug } = useParams();
  const { user } = useAuth();
  const guide = slug ? findGuide(slug) : null;

  useSeo({
    title: guide ? `${guide.title} · HobbyShare` : 'Guides · HobbyShare',
    description: guide
      ? guide.description
      : 'Practical guides for renting, sharing, and caring for hobby items.',
    type: guide ? 'article' : 'website',
    url: guide
      ? `${window.location.origin}/guides/${guide.slug}`
      : `${window.location.origin}/guides`,
    jsonLd: guide ? guideJsonLd(guide) : guidesIndexJsonLd(),
    noindex: Boolean(slug && !guide),
  });

  if (slug && !guide) {
    return (
      <div className="container-page py-16">
        <EmptyState
          icon={BookOpen}
          title="Guide Not Found"
          description="It may have been renamed. Browse other guides."
          action={
            <Link to="/guides" className={buttonClass('dark', 'md')}>
              All Guides
            </Link>
          }
        />
      </div>
    );
  }

  if (guide) {
    const related = GUIDES.filter((item) => item.slug !== guide.slug).slice(0, 3);
    return (
      <article className="container-page py-8 lg:py-12">
        <Link
          to="/guides"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted transition hover:text-ink"
        >
          <ArrowRight size={14} /> All Guides
        </Link>

        <header className="mx-auto mt-6 max-w-3xl">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium text-muted">
            <span className="rounded-full bg-lime-soft px-2.5 py-1 font-semibold text-ink">
              {guide.category}
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock size={12} /> {guide.readMinutes} min read
            </span>
            <span className="inline-flex items-center gap-1">
              <CalendarDays size={12} /> Updated {formatDate(guide.updated, { short: true })}
            </span>
          </div>
          <h1 className="mt-4 text-balance font-display text-3xl font-semibold leading-tight tracking-[-0.035em] sm:text-4xl">
            {guide.title}
          </h1>
          <p className="mt-4 text-[15px] leading-7 text-ink/70">{guide.intro}</p>
        </header>

        <div className="mx-auto mt-8 max-w-3xl space-y-8">
          {guide.sections.map((section) => (
            <section key={section.heading}>
              <h2 className="font-display text-xl font-semibold tracking-[-0.02em]">
                {section.heading}
              </h2>
              {section.paragraphs?.map((paragraph) => (
                <p key={paragraph} className="mt-3 text-[15px] leading-7 text-ink/75">
                  {paragraph}
                </p>
              ))}
              {section.bullets?.length ? (
                <ul className="mt-4 space-y-2 rounded-2xl border border-line bg-surface p-4">
                  {section.bullets.map((bullet) => (
                    <li key={bullet} className="flex gap-2.5 text-sm leading-6 text-ink/80">
                      <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-lime-dark" />
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>
              ) : null}
            </section>
          ))}
        </div>

        <AdSlot className="mx-auto mt-10 max-w-3xl" />

        <div className="mx-auto mt-10 max-w-3xl rounded-3xl border border-line bg-lime-soft/60 p-6 sm:flex sm:items-center sm:justify-between sm:gap-6">
          <div>
            <p className="font-display text-lg font-semibold">Want to try it yourself?</p>
            <p className="mt-1 text-sm leading-6 text-ink/70">
              Browse items near you, or list something you own.
            </p>
          </div>
          <div className="mt-4 flex shrink-0 flex-wrap gap-2 sm:mt-0">
            <Link to="/explore" className={buttonClass('dark', 'md')}>
              Browse Items
            </Link>
            <Link to={user ? '/create-listing' : '/signup'} className={buttonClass('outline', 'md')}>
              List Your Items
            </Link>
          </div>
        </div>

        <section className="mx-auto mt-12 max-w-3xl">
          <h2 className="font-display text-xl font-semibold">Continue Reading</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {related.map((item) => (
              <Link
                key={item.slug}
                to={`/guides/${item.slug}`}
                className="group rounded-2xl border border-line bg-surface p-4 transition hover:-translate-y-0.5 hover:shadow-soft"
              >
                <p className="text-[10px] font-semibold text-muted">{item.category}</p>
                <p className="mt-2 text-sm font-semibold leading-5 group-hover:underline">
                  {item.title}
                </p>
                <span className="mt-3 inline-flex items-center gap-1 text-[11px] font-medium text-muted">
                  {item.readMinutes} min <ArrowLeft size={11} />
                </span>
              </Link>
            ))}
          </div>
        </section>
      </article>
    );
  }

  return (
    <div className="container-page py-8 lg:py-12">
      <div className="max-w-2xl">
        <span className="eyebrow">Guides</span>
        <h1 className="mt-2 font-display text-4xl font-semibold tracking-[-0.04em] sm:text-5xl">
          Rent Smart, Share Better
        </h1>
        <p className="mt-3 text-[15px] leading-7 text-muted">
          Practical tips for hassle-free renting, seamless sharing, and caring for items. No fluff, no
          affiliate links.
        </p>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {GUIDES.map((item) => (
          <Link
            key={item.slug}
            to={`/guides/${item.slug}`}
            className="group flex flex-col rounded-3xl border border-line bg-surface p-5 transition duration-300 hover:-translate-y-0.5 hover:shadow-lift"
          >
            <span className="w-fit rounded-full bg-lime-soft px-2.5 py-1 text-[10px] font-semibold text-ink">
              {item.category}
            </span>
            <h2 className="mt-4 font-display text-lg font-semibold leading-snug group-hover:underline">
              {item.title}
            </h2>
            <p className="mt-2 flex-1 text-[13px] leading-6 text-muted">{item.description}</p>
            <div className="mt-4 flex items-center justify-between border-t border-line/70 pt-3 text-[11px] text-muted">
              <span className="inline-flex items-center gap-1">
                <Clock size={12} /> {item.readMinutes} min read
              </span>
              <ArrowLeft size={14} className="transition group-hover:-translate-x-0.5" />
            </div>
          </Link>
        ))}
      </div>

      <AdSlot className="mt-10" />
    </div>
  );
}
