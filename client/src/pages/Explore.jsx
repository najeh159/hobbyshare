import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  CalendarSearch,
  Filter,
  LayoutGrid,
  Map as MapIcon,
  PackageSearch,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import ListingGrid from '../components/listing/ListingGrid.jsx';
import CategoryChips from '../components/listing/CategoryChips.jsx';
import ExploreFilters from '../components/listing/ExploreFilters.jsx';
import Pagination from '../components/ui/Pagination.jsx';
import Button from '../components/ui/Button.jsx';
import Modal from '../components/ui/Modal.jsx';
import AdSlot from '../components/ads/AdSlot.jsx';
import { api, buildQuery } from '../lib/api.js';
import { addDaysISO, formatDateRange, todayISO } from '../lib/dates.js';
import { categoryLabel } from '../lib/constants.js';
import { useSeo } from '../lib/seo.js';

const FILTER_KEYS = ['q', 'category', 'country', 'city', 'minPrice', 'maxPrice', 'bbox'];

// Leaflet is only downloaded when someone opens the map view.
const ExploreMap = lazy(() => import('../components/listing/ExploreMap.jsx'));

function upcomingWeekend() {
  const today = todayISO();
  const weekday = new Date(`${today}T00:00:00.000Z`).getUTCDay();
  if (weekday === 0) return { from: today, to: today };
  const saturday = addDaysISO(today, (6 - weekday + 7) % 7);
  return { from: saturday, to: addDaysISO(saturday, 1) };
}

export default function Explore() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [data, setData] = useState({ listings: [], total: 0, pages: 0, page: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [mobileFilters, setMobileFilters] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [view, setView] = useState('grid');
  const [mapData, setMapData] = useState({ listings: [], total: 0 });
  const [mapLoading, setMapLoading] = useState(false);
  const [mapError, setMapError] = useState('');
  // Visible map rectangle after the person pans or zooms the map themselves.
  const [draftBox, setDraftBox] = useState('');

  const filters = useMemo(
    () => ({
      q: searchParams.get('q') || '',
      category: searchParams.get('category') || '',
      country: searchParams.get('country') || '',
      city: searchParams.get('city') || '',
      minPrice: searchParams.get('minPrice') || '',
      maxPrice: searchParams.get('maxPrice') || '',
      bbox: searchParams.get('bbox') || '',
      from: searchParams.get('from') || '',
      to: searchParams.get('to') || '',
      sort: searchParams.get('sort') || 'newest',
      page: Math.max(1, Number(searchParams.get('page')) || 1),
    }),
    [searchParams]
  );

  const [queryInput, setQueryInput] = useState(filters.q);

  const origin = window.location.origin;
  const canonicalParts = [];
  if (filters.category) canonicalParts.push(`category=${encodeURIComponent(filters.category)}`);
  if (filters.city) canonicalParts.push(`city=${encodeURIComponent(filters.city)}`);
  if (filters.page > 1) canonicalParts.push(`page=${filters.page}`);
  const canonicalUrl = `${origin}/explore${
    canonicalParts.length ? `?${canonicalParts.join('&')}` : ''
  }`;
  const seoTitle = filters.category
    ? `كراء ${categoryLabel(filters.category)}${filters.city ? ` في ${filters.city}` : ' في تونس'} · HobbyShare`
    : filters.city
      ? `كراء حوايج في ${filters.city} · HobbyShare`
      : 'استكشف حوايج الكراء · HobbyShare';
  const seoDescription = filters.category
    ? `إعلانات كراء ${categoryLabel(filters.category)}${filters.city ? ` في ${filters.city}` : ' في تونس'}. قارن الأسعار بالدينار التونسي والتواريخ وأصحاب الحوايج على HobbyShare.`
    : filters.city
      ? `إعلانات كراء حوايج الهوايات في ${filters.city} بالدينار التونسي — تسليم مباشر بين الناس على HobbyShare.`
      : 'قلّب على حوايج الهوايات للكراء حسب النوع، المدينة، السعر والتواريخ. أسعار بالدينار التونسي وتسليم مباشر بين الناس في تونس.';

  useSeo({
    title: seoTitle,
    description: seoDescription,
    url: canonicalUrl,
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'CollectionPage',
          name: seoTitle,
          description: seoDescription,
          url: canonicalUrl,
          inLanguage: 'ar',
          isPartOf: { '@type': 'WebSite', name: 'HobbyShare', url: origin },
        },
        ...(data.listings.length
          ? [
              {
                '@type': 'ItemList',
                itemListElement: data.listings.slice(0, 9).map((listing, index) => ({
                  '@type': 'ListItem',
                  position: index + 1,
                  name: listing.title,
                  url: `${origin}/item/${listing.id}`,
                })),
              },
            ]
          : []),
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'الرئيسية', item: origin },
            { '@type': 'ListItem', position: 2, name: 'استكشاف', item: `${origin}/explore` },
          ],
        },
      ],
    },
  });

  useEffect(() => {
    setQueryInput(filters.q);
  }, [filters.q]);

  const paramsKey = searchParams.toString();

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');

    const timer = window.setTimeout(async () => {
      try {
        const query = buildQuery({
          q: filters.q,
          category: filters.category,
          country: filters.country,
          city: filters.city,
          minPrice: filters.minPrice,
          maxPrice: filters.maxPrice,
          bbox: filters.bbox,
          from: filters.from,
          to: filters.to,
          sort: filters.sort,
          page: filters.page,
          limit: 9,
        });
        const result = await api.get(`/listings${query}`, { signal: controller.signal });
        if (!controller.signal.aborted) setData(result);
      } catch (loadError) {
        if (!controller.signal.aborted && loadError.name !== 'AbortError') {
          setError(loadError.message);
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 280);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
    // Query string fully describes the request.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paramsKey, reloadKey]);

  useEffect(() => {
    if (view !== 'map') return undefined;
    const controller = new AbortController();
    setMapLoading(true);
    setMapError('');

    const query = buildQuery({
      q: filters.q,
      category: filters.category,
      country: filters.country,
      city: filters.city,
      minPrice: filters.minPrice,
      maxPrice: filters.maxPrice,
      bbox: filters.bbox,
      from: filters.from,
      to: filters.to,
      sort: filters.sort,
      page: 1,
      limit: 200,
      map: true,
    });

    api
      .get(`/listings${query}`, { signal: controller.signal })
      .then((result) => {
        if (!controller.signal.aborted) setMapData(result);
      })
      .catch((loadError) => {
        if (!controller.signal.aborted && loadError.name !== 'AbortError') {
          setMapError(loadError.message);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setMapLoading(false);
      });

    return () => controller.abort();
    // Query string + view fully describe the map request.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, paramsKey, reloadKey]);

  function updateFilters(patch, { resetPage = true } = {}) {
    const next = new URLSearchParams(searchParams);
    Object.entries(patch).forEach(([key, value]) => {
      if (value === undefined || value === null || value === '') next.delete(key);
      else next.set(key, String(value));
    });
    if (resetPage) next.delete('page');
    setSearchParams(next, { replace: true });
  }

  function handleQueryChange(value) {
    setQueryInput(value);
    updateFilters({ q: value });
  }

  function clearFilters() {
    setQueryInput('');
    setDraftBox('');
    setSearchParams({}, { replace: true });
  }

  const activeCount =
    FILTER_KEYS.filter((key) => searchParams.get(key)).length +
    (filters.from || filters.to ? 1 : 0);
  const hasFilters = activeCount > 0;
  const page = Number(data.page) || filters.page;
  const pages = Number(data.pages) || 0;
  const weekend = upcomingWeekend();
  const weekendActive = filters.from === weekend.from && filters.to === weekend.to;
  const dateLabel =
    filters.from && filters.to
      ? formatDateRange(filters.from, filters.to)
      : filters.from
        ? `من ${formatDateRange(filters.from, filters.from)}`
        : filters.to
          ? `لحدود ${formatDateRange(filters.to, filters.to)}`
          : '';
  const detailSearch =
    filters.from && filters.to ? `?from=${filters.from}&to=${filters.to}` : '';

  return (
    <div className="container-page py-8 lg:py-12">
      <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
        <div>
          <span className="eyebrow">قلّب في تونس</span>
          <h1 className="mt-2 text-balance font-display text-4xl font-semibold sm:text-5xl">
            لقى هوايتك الجاية.
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-6 text-muted">
            حوايج حقيقية من ناس حقيقيين — قلّب حسب التواريخ والنوع والمدينة وسعر النهار. كل كراء
            يتقبل من صاحب الحاجة.
          </p>
        </div>
        <div className="w-full lg:max-w-sm">
          <div className="relative">
            <Search size={17} className="pointer-events-none absolute start-4 top-1/2 -translate-y-1/2 text-muted" />
            <input
              value={queryInput}
              onChange={(event) => handleQueryChange(event.target.value)}
              placeholder="قلّب باسم الحاجة…"
              className="input-base h-12 ps-11 pe-10"
              aria-label="قلّب باسم الحاجة"
            />
            {queryInput && (
              <button
                type="button"
                onClick={() => handleQueryChange('')}
                className="absolute end-3 top-1/2 grid h-6 w-6 -translate-y-1/2 place-items-center rounded-full text-muted hover:bg-ink/[0.06] hover:text-ink"
                aria-label="امسح البحث"
              >
                <X size={13} />
              </button>
            )}
          </div>
          <div className="mt-2.5 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() =>
                weekendActive
                  ? updateFilters({ from: '', to: '' })
                  : updateFilters({ from: weekend.from, to: weekend.to })
              }
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                weekendActive
                  ? 'border-ink bg-ink text-bone'
                  : 'border-line bg-surface hover:border-ink/25'
              }`}
            >
              <CalendarSearch size={13} />
              هذا السيمانة
            </button>
            {filters.from && filters.to && !weekendActive && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-lime-soft px-3 py-1.5 text-xs font-medium text-ink">
                متاح {dateLabel}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="no-scrollbar mt-8 flex items-center gap-3 overflow-x-auto pb-1 lg:hidden">
        <button
          type="button"
          onClick={() => setMobileFilters(true)}
          className="btn btn-outline btn-sm shrink-0"
        >
          <SlidersHorizontal size={14} />
          فلترة
          {activeCount > 0 && (
            <span className="grid h-4 min-w-4 place-items-center rounded-full bg-ink px-1 text-[10px] font-bold text-bone">
              {activeCount}
            </span>
          )}
        </button>
        <CategoryChips
          value={filters.category}
          onChange={(value) => updateFilters({ category: value })}
          className="flex-1"
        />
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[260px_1fr] xl:grid-cols-[280px_1fr]">
        <aside className="hidden lg:block">
          <div className="sticky top-24 rounded-3xl border border-line bg-surface p-5 shadow-soft">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
                <Filter size={16} /> فلترة
              </h2>
              {activeCount > 0 && (
                <span className="rounded-full bg-lime-soft px-2 py-0.5 text-[10px] font-semibold">
                  {activeCount} مختارة
                </span>
              )}
            </div>
            <ExploreFilters
              filters={filters}
              onChange={updateFilters}
              onClear={clearFilters}
              activeCount={activeCount}
            />
          </div>
        </aside>

        <div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted">
              {loading ? (
                'نقلّب…'
              ) : (
                <>
                  <span className="font-semibold text-ink">{data.total}</span>{' '}
                  {data.total === 1 ? 'إعلان' : 'إعلانات'}
                  {filters.city
                    ? ` في ${filters.city}`
                    : filters.country
                      ? ` في ${filters.country}`
                      : filters.bbox
                        ? ' في المنطقة هذي'
                        : ' في تونس'}
                  {filters.from && filters.to ? ` · متاح ${dateLabel}` : ''}
                </>
              )}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-full border border-line bg-surface p-0.5" role="group" aria-label="طريقة العرض">
                <button
                  type="button"
                  onClick={() => setView('grid')}
                  aria-pressed={view === 'grid'}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition ${
                    view === 'grid' ? 'bg-ink text-bone' : 'text-muted hover:text-ink'
                  }`}
                >
                  <LayoutGrid size={13} /> شبكة
                </button>
                <button
                  type="button"
                  onClick={() => setView('map')}
                  aria-pressed={view === 'map'}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition ${
                    view === 'map' ? 'bg-ink text-bone' : 'text-muted hover:text-ink'
                  }`}
                >
                  <MapIcon size={13} /> خريطة
                </button>
              </div>
              <label htmlFor="desktop-sort" className="hidden text-xs text-muted sm:block">
                ترتيب
              </label>
              <select
                id="desktop-sort"
                value={filters.sort}
                onChange={(event) => updateFilters({ sort: event.target.value })}
                className="h-9 cursor-pointer rounded-full border border-line bg-surface px-3 pe-8 text-xs font-medium outline-none transition focus:ring-4 focus:ring-lime/25"
              >
                <option value="newest">الأحدث أولًا</option>
                <option value="price_asc">أرخص سعر</option>
                <option value="price_desc">أغلى سعر</option>
              </select>
            </div>
          </div>

          {hasFilters && (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {filters.category && (
                <FilterPill
                  label={categoryLabel(filters.category)}
                  onRemove={() => updateFilters({ category: '' })}
                />
              )}
              {filters.country && (
                <FilterPill label={filters.country} onRemove={() => updateFilters({ country: '' })} />
              )}
              {filters.city && (
                <FilterPill label={filters.city} onRemove={() => updateFilters({ city: '' })} />
              )}
              {filters.bbox && (
                <FilterPill
                  label="المنطقة الظاهرة في الخريطة"
                  onRemove={() => {
                    setDraftBox('');
                    updateFilters({ bbox: '' });
                  }}
                />
              )}
              {filters.q && (
                <FilterPill label={`«${filters.q}»`} onRemove={() => handleQueryChange('')} />
              )}
              {(filters.from || filters.to) && (
                <FilterPill label={`متاح ${dateLabel}`} onRemove={() => updateFilters({ from: '', to: '' })} />
              )}
              {(filters.minPrice || filters.maxPrice) && (
                <FilterPill
                  label={`${filters.minPrice || 0}–${filters.maxPrice || '∞'} د.ت`}
                  onRemove={() => updateFilters({ minPrice: '', maxPrice: '' })}
                />
              )}
              <button
                type="button"
                onClick={clearFilters}
                className="text-xs font-medium text-muted underline-offset-4 hover:text-ink hover:underline"
              >
                امسح الكل
              </button>
            </div>
          )}

          <div className="mt-5">
            {view === 'map' ? (
              mapError ? (
                <div className="flex flex-col items-start gap-4 rounded-3xl border border-danger/20 bg-danger-soft/50 p-6">
                  <p className="text-sm text-danger">{mapError}</p>
                  <Button variant="outline" size="sm" onClick={() => setReloadKey((key) => key + 1)}>
                    عاود المحاولة
                  </Button>
                </div>
              ) : (
                <div className="relative">
                  <Suspense
                    fallback={
                      <div className="grid h-[520px] place-items-center rounded-3xl border border-line bg-surface text-sm text-muted">
                        الخريطة تتحمّل…
                      </div>
                    }
                  >
                    <ExploreMap
                      listings={mapData.listings}
                      loading={mapLoading}
                      bounds={filters.bbox}
                      autoFit={!filters.bbox}
                      onViewportChange={setDraftBox}
                    />
                  </Suspense>
                  {draftBox && draftBox !== filters.bbox && (
                    <button
                      type="button"
                      onClick={() => updateFilters({ bbox: draftBox })}
                      className="absolute left-1/2 top-4 z-[900] inline-flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-xs font-semibold text-bone shadow-soft transition hover:bg-ink/90"
                    >
                      <Search size={13} /> قلّب في المنطقة هذي
                    </button>
                  )}
                </div>
              )
            ) : error ? (
              <div className="flex flex-col items-start gap-4 rounded-3xl border border-danger/20 bg-danger-soft/50 p-6">
                <p className="text-sm text-danger">{error}</p>
                <Button variant="outline" size="sm" onClick={() => setReloadKey((key) => key + 1)}>
                  عاود المحاولة
                </Button>
              </div>
            ) : (
              <ListingGrid
                listings={data.listings}
                loading={loading}
                skeletonCount={6}
                emptyIcon={PackageSearch}
                linkSearch={detailSearch}
                emptyTitle="ما فمّاش حاجة بالفلتر هذا"
                emptyDescription={
                  filters.from && filters.to
                    ? `ما فمّاش حاجة متاحة ${dateLabel}. جرّب تواريخ أخرى، وسّع المنطقة ولا امسح فلتر.`
                    : 'جرّب بحث أوسع، مدينة أخرى ولا سعر أعلى. الحوايج المليحة موجودة.'
                }
                emptyAction={
                  hasFilters ? (
                    <Button variant="dark" onClick={clearFilters}>
                      امسح الفلاتر
                    </Button>
                  ) : (
                    <Link to="/signup" className="btn btn-dark btn-md">
                      اعمل حساب وانشر إعلان
                    </Link>
                  )
                }
              />
            )}
          </div>

          {view === 'grid' && (
            <Pagination
              page={page}
              pages={pages}
              onChange={(nextPage) => {
                updateFilters({ page: nextPage }, { resetPage: false });
                window.scrollTo({ top: 200, behavior: 'smooth' });
              }}
            />
          )}
        </div>
      </div>

      {/* Below-the-fold ad unit; renders only for visitors in Tunisia. */}
      <AdSlot className="mt-10" />

      <Modal
        open={mobileFilters}
        onClose={() => setMobileFilters(false)}
        title="فلترة"
        description="ضيّق البحث على الحاجة اللي تحب تكرّيها."
        footer={
          <Button className="w-full" onClick={() => setMobileFilters(false)}>
            ورّي {data.total} {data.total === 1 ? 'إعلان' : 'إعلانات'}
          </Button>
        }
        className="lg:hidden"
      >
        <ExploreFilters
          filters={filters}
          onChange={updateFilters}
          onClear={clearFilters}
          activeCount={activeCount}
        />
      </Modal>
    </div>
  );
}

function FilterPill({ label, onRemove }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-2.5 py-1 text-[11px] font-medium">
      {label}
      <button type="button" onClick={onRemove} aria-label={`امسح فلتر ${label}`} className="text-muted hover:text-ink">
        <X size={11} />
      </button>
    </span>
  );
}
