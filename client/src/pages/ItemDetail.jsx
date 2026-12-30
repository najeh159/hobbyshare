import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  Flag,
  Image as ImageIcon,
  MapPin,
  PackageX,
  Share2,
  ShieldCheck,
  Sparkles,
  Tag,
} from 'lucide-react';
import Avatar from '../components/ui/Avatar.jsx';
import Price from '../components/ui/Price.jsx';
import Rating from '../components/ui/Rating.jsx';
import Button, { buttonClass } from '../components/ui/Button.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import Modal from '../components/ui/Modal.jsx';
import ImageWithFallback from '../components/ui/ImageWithFallback.jsx';
import { Skeleton } from '../components/ui/Skeleton.jsx';
import CategoryIcon from '../components/ui/CategoryIcon.jsx';
import BookingWidget from '../components/booking/BookingWidget.jsx';
import AvailabilityCalendar from '../components/booking/AvailabilityCalendar.jsx';
import ListingCard from '../components/listing/ListingCard.jsx';
import AdSlot from '../components/ads/AdSlot.jsx';
import FavoriteButton from '../components/ui/FavoriteButton.jsx';
import ReportModal from '../components/reports/ReportModal.jsx';
import { api } from '../lib/api.js';
import { listingJsonLd, useSeo } from '../lib/seo.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useCategories } from '../context/CategoryContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { formatDate } from '../lib/dates.js';
import { categoryLabel, conditionLabel } from '../lib/constants.js';

export default function ItemDetail() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const { categories } = useCategories();
  const { toast } = useToast();
  const [data, setData] = useState(null);
  const [similar, setSimilar] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeImage, setActiveImage] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const initialStart = searchParams.get('from') || '';
  const initialEnd = searchParams.get('to') || '';
  const seoListing = data?.listing;

  useSeo({
    title: seoListing ? `${seoListing.title} · HobbyShare` : 'Listing · HobbyShare',
    description: seoListing
      ? `${String(seoListing.description || '').replace(/\s+/g, ' ').slice(0, 150)} for rent from ${seoListing.location?.city || 'an owner nearby'} at ${seoListing.dailyPrice} ${seoListing.currency || 'EUR'} per day.`
      : 'Check out this listing for rent on HobbyShare.',
    image: seoListing?.images?.[0] || '',
    type: 'product',
    jsonLd: listingJsonLd(seoListing),
  });

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setData(null);
    setActiveImage(0);

    api
      .get(`/listings/${id}`)
      .then((result) => {
        if (!active) return;
        setData(result);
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
  }, [id, reloadKey]);

  useEffect(() => {
    if (!data?.listing) return undefined;
    let active = true;
    api
      .get(`/listings?category=${encodeURIComponent(data.listing.category)}&limit=5`)
      .then((result) => {
        if (!active) return;
        setSimilar(result.listings.filter((item) => item.id !== data.listing.id).slice(0, 4));
      })
      .catch(() => {
        if (active) setSimilar([]);
      });
    return () => {
      active = false;
    };
  }, [data?.listing?.id]);

  async function refreshListing() {
    try {
      const result = await api.get(`/listings/${id}`);
      setData(result);
    } catch {
      // Keep the current view if the refresh fails.
    }
  }

  async function handleShare() {
    if (!data?.listing) return;
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: data.listing.title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      toast.success('Listing URL copied.');
    } catch {
      toast.info('Copy the URL from the browser to share the listing.');
    }
  }

  if (loading) {
    return (
      <div className="container-page py-8">
        <div className="grid gap-10 lg:grid-cols-[1fr_380px]">
          <div>
            <Skeleton className="aspect-[4/3] w-full rounded-4xl" />
            <Skeleton className="mt-6 h-10 w-2/3" />
            <Skeleton className="mt-3 h-5 w-1/3" />
            <Skeleton className="mt-8 h-32 w-full" />
            <Skeleton className="mt-6 h-64 w-full rounded-4xl" />
          </div>
          <Skeleton className="h-[480px] rounded-3xl" />
        </div>
      </div>
    );
  }

  if (error || !data?.listing) {
    return (
      <div className="container-page py-16">
        <EmptyState
          icon={PackageX}
          title="Listing not found"
          description={error || 'The item may have been removed by the owner.'}
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Link to="/explore" className={buttonClass('dark', 'md')}>
                View other items
              </Link>
              <Button variant="outline" onClick={() => setReloadKey((key) => key + 1)}>
                Try again
              </Button>
            </div>
          }
        />
      </div>
    );
  }

  const { listing, ownerStats, bookedRanges } = data;
  const images = listing.images?.length ? listing.images : ['/placeholder.svg'];
  const category = categories.find((c) => c.value === listing.category);
  const ownerFirstName = listing.owner?.name?.split(' ')[0] || 'the owner';
  const memberSince = ownerStats?.memberSince ? formatDate(ownerStats.memberSince, { short: true, hideYear: true }) : null;

  return (
    <div className="container-page pb-24 pt-6 lg:pb-16 lg:pt-8">
      <nav className="mb-5 flex flex-wrap items-center gap-2 text-xs text-muted" aria-label="Breadcrumb navigation">
        <Link to="/explore" className="transition hover:text-ink">
          Browse
        </Link>
        <span>/</span>
        <Link
          to={`/explore?category=${encodeURIComponent(listing.category)}`}
          className="transition hover:text-ink"
        >
          {listing.category}
        </Link>
        <span>/</span>
        <span className="max-w-[220px] truncate text-ink/70">{listing.title}</span>
      </nav>

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-12">
        <div className="min-w-0">
          {/* Gallery */}
          <div className="overflow-hidden rounded-4xl border border-line bg-surface p-2 shadow-soft">
            <button
              type="button"
              onClick={() => setLightboxOpen(true)}
              className="group relative block w-full overflow-hidden rounded-3xl bg-line/50"
              aria-label="Open listing images"
            >
              <ImageWithFallback
                src={images[activeImage]}
                alt={listing.title}
                className="aspect-[4/3] w-full object-cover transition duration-700 group-hover:scale-[1.01]"
              />
              <span className="absolute bottom-3 end-3 inline-flex items-center gap-1.5 rounded-full bg-ink/70 px-3 py-1.5 text-[11px] font-medium text-bone backdrop-blur">
                <ImageIcon size={13} /> {images.length} images
              </span>
            </button>

            {images.length > 1 && (
              <div className="mt-2 flex gap-2 overflow-x-auto pb-1">
                {images.map((image, index) => (
                  <button
                    key={`${image}-${index}`}
                    type="button"
                    onClick={() => setActiveImage(index)}
                    className={`relative h-16 w-20 shrink-0 overflow-hidden rounded-xl border-2 transition sm:h-[72px] sm:w-24 ${
                      activeImage === index ? 'border-ink' : 'border-transparent opacity-70 hover:opacity-100'
                    }`}
                    aria-label={`Show image ${index + 1}`}
                  >
                    <ImageWithFallback src={image} alt="" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Header */}
          <div className="mt-8">
            <div className="flex flex-wrap items-center gap-2">
              <Link
                to={`/explore?category=${encodeURIComponent(listing.category)}`}
                className="inline-flex items-center gap-1.5 rounded-full bg-lime-soft px-3 py-1 text-[11px] font-semibold text-ink transition hover:bg-lime"
              >
                <CategoryIcon name={category?.icon} size={12} />
                {listing.category}
              </Link>
              <span className="rounded-full border border-line px-3 py-1 text-[11px] font-medium text-muted">
                {conditionLabel(listing.condition)}
              </span>
              {listing.owner?.emailVerified && (
                <span className="inline-flex items-center gap-1 rounded-full border border-line px-3 py-1 text-[11px] font-medium text-muted">
                  <ShieldCheck size={12} /> Verified member
                </span>
              )}
              {listing.status === 'paused' && (
                <span className="rounded-full bg-[#FFF3D6] px-3 py-1 text-[11px] font-semibold text-[#8A5C00]">
                  Paused
                </span>
              )}
            </div>

            <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
              <h1 className="max-w-2xl text-balance font-display text-3xl font-semibold leading-tight tracking-[-0.035em] sm:text-4xl lg:text-[42px]">
                {listing.title}
              </h1>
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                {user && user.id !== listing.ownerId && (
                  <button
                    type="button"
                    onClick={() => setReportOpen(true)}
                    className="inline-flex shrink-0 items-center gap-2 rounded-full border border-line bg-surface px-3.5 py-2 text-xs font-medium text-muted transition hover:border-danger/30 hover:text-danger"
                  >
                    <Flag size={14} /> Report
                  </button>
                )}
                <FavoriteButton
                  listingId={listing.id}
                  initialFavorite={listing.isFavorite}
                  initialCount={listing.favoriteCount}
                  showCount
                />
                <button
                  type="button"
                  onClick={handleShare}
                  className="inline-flex shrink-0 items-center gap-2 rounded-full border border-line bg-surface px-3.5 py-2 text-xs font-medium transition hover:border-ink/25"
                >
                  <Share2 size={14} /> Share
                </button>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-muted">
              <Link
                to={`/explore?city=${encodeURIComponent(listing.location.city)}`}
                className="inline-flex items-center gap-1.5 transition hover:text-ink"
              >
                <MapPin size={14} /> {listing.location.city}, {listing.location.country}
              </Link>
              {ownerStats?.reviewCount > 0 && (
                <span className="inline-flex items-center gap-1.5">
                  <Rating value={ownerStats.rating} count={ownerStats.reviewCount} size={13} />
                </span>
              )}
              {ownerStats?.response?.label && (
                <span className="inline-flex items-center gap-1.5">
                  <Clock size={14} /> {ownerStats.response.label}
                </span>
              )}
              {listing.views > 0 && (
                <span className="inline-flex items-center gap-1.5">
                  <Eye size={14} /> {listing.views} views
                </span>
              )}
              {listing.favoriteCount > 0 && (
                <span className="inline-flex items-center gap-1.5">
                  {listing.favoriteCount} favorites
                </span>
              )}
            </div>

            <div className="mt-6 flex items-baseline gap-2 lg:hidden">
              <Price
                amount={listing.dailyPrice}
                currency={listing.currency}
                className="font-display text-2xl font-semibold"
                suffix=" / day"
              />
            </div>
          </div>

          <div className="my-7 h-px bg-line" />

          {/* Description */}
          <section>
            <h2 className="font-display text-xl font-semibold">About this item</h2>
            <p className="mt-3 whitespace-pre-line text-[15px] leading-7 text-ink/75">
              {listing.description}
            </p>
          </section>

          <section className="mt-7 grid gap-3 sm:grid-cols-2">
            <Detail icon={Tag} label="Category" value={categoryLabel(listing.category)} />
            <Detail icon={Sparkles} label="Condition" value={conditionLabel(listing.condition)} />
            <Detail
              icon={CalendarDays}
              label="Availability"
              value={
                listing.availability?.from && listing.availability?.to
                  ? `${formatDate(listing.availability.from, { short: true })} – ${formatDate(listing.availability.to)}`
                  : 'Inquire with the owner'
              }
            />
            <Detail
              icon={MapPin}
              label="Pickup"
              value={`${listing.location.city}, ${listing.location.country}`}
            />
          </section>

          <div className="mt-8">
            <AvailabilityCalendar
              from={listing.availability?.from}
              to={listing.availability?.to}
              bookedRanges={bookedRanges}
              blockedRanges={listing.blockedRanges}
            />
          </div>

          {/* Owner */}
          {listing.owner && (
            <section className="mt-8 rounded-3xl border border-line bg-surface p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-center gap-4">
                  <Avatar name={listing.owner.name} src={listing.owner.avatar} size="lg" />
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
                      Owner
                    </p>
                    <h2 className="font-display text-xl font-semibold">{listing.owner.name}</h2>
                    <p className="mt-0.5 text-xs text-muted">
                      {listing.owner.location?.city}
                      {memberSince ? ` · Member since ${memberSince}` : ''}
                    </p>
                    {ownerStats?.reviewCount > 0 && (
                      <div className="mt-1.5">
                        <Rating value={ownerStats.rating} count={ownerStats.reviewCount} size={12} />
                      </div>
                    )}
                  </div>
                </div>
                <Link to={`/profile/${listing.ownerId}`} className={buttonClass('outline', 'sm')}>
                  View profile
                </Link>
              </div>
              {(ownerStats?.bio || listing.owner.bio) && (
                <p className="mt-5 max-w-2xl text-sm leading-6 text-ink/75">
                  {ownerStats?.bio || listing.owner.bio}
                </p>
              )}
              <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 border-t border-line/70 pt-4 text-xs text-muted">
                <span>
                  <strong className="text-ink">{ownerStats?.reviewCount || 0}</strong> reviews
                </span>
                {listing.owner.emailVerified && (
                  <span className="inline-flex items-center gap-1.5">
                    <ShieldCheck size={13} /> Verified email
                  </span>
                )}
                {ownerStats?.response?.label && (
                  <span className="inline-flex items-center gap-1.5">
                    <Clock size={13} /> {ownerStats.response.label}
                  </span>
                )}
                {listing.owner.location?.city && <span>{listing.owner.location.city}</span>}
              </div>
            </section>
          )}

          {/* One consented, below-the-fold ad unit. Never placed near booking. */}
          <AdSlot className="mt-10" />

          {/* Similar */}
          {similar.length > 0 && (
            <section className="mt-12">
              <div className="flex items-end justify-between gap-4">
                <h2 className="font-display text-2xl font-semibold tracking-[-0.02em]">
                  More in {categoryLabel(listing.category)}
                </h2>
                <Link
                  to={`/explore?category=${encodeURIComponent(listing.category)}`}
                  className="text-sm font-semibold underline-offset-4 hover:underline"
                >
                  View all
                </Link>
              </div>
              <div className="mt-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
                {similar.map((item) => (
                  <ListingCard key={item.id} listing={item} />
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Booking */}
        <div id="booking" className="scroll-mt-24">
          <div className="lg:sticky lg:top-24">
            <BookingWidget
              listing={listing}
              bookedRanges={bookedRanges}
              blockedRanges={listing.blockedRanges}
              initialStart={initialStart}
              initialEnd={initialEnd}
              onBooked={refreshListing}
            />
            <div className="mt-4 rounded-2xl border border-line bg-white/50 p-4 text-[11px] leading-5 text-muted">
              <p className="font-semibold text-ink">Payment and pricing</p>
              <p className="mt-1">
                This listing is priced in {listing.currency || 'EUR'}. Members arrange payment and any deposit directly;
                the total will be confirmed before pickup.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile booking bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-bone/95 px-4 py-3 backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-lg items-center justify-between gap-4">
          <div>
            <Price
              amount={listing.dailyPrice}
              currency={listing.currency}
              className="font-display text-xl font-semibold"
              suffix=" / day"
            />
            <p className="text-[10px] text-muted">{ownerFirstName} · {listing.location.city}</p>
          </div>
          <a href="#booking" className="btn btn-primary btn-md px-6">
            Select dates
          </a>
        </div>
      </div>

      <Modal
        open={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
        title={listing.title}
        size="lg"
        className="sm:max-w-4xl"
      >
        <div className="relative overflow-hidden rounded-2xl bg-ink/5">
          <ImageWithFallback
            src={images[activeImage]}
            alt={listing.title}
            className="max-h-[65vh] w-full object-contain"
          />
          {images.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => setActiveImage((value) => (value - 1 + images.length) % images.length)}
                className="absolute start-3 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-surface/90 shadow-soft"
                aria-label="Previous image"
              >
                <ChevronRight size={18} />
              </button>
              <button
                type="button"
                onClick={() => setActiveImage((value) => (value + 1) % images.length)}
                className="absolute end-3 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-surface/90 shadow-soft"
                aria-label="Next image"
              >
                <ChevronLeft size={18} />
              </button>
            </>
          )}
        </div>
        <div className="mt-3 flex gap-2 overflow-x-auto">
          {images.map((image, index) => (
            <button
              key={`${image}-thumb-${index}`}
              type="button"
              onClick={() => setActiveImage(index)}
              className={`h-14 w-20 shrink-0 overflow-hidden rounded-lg border-2 ${
                activeImage === index ? 'border-ink' : 'border-transparent opacity-60'
              }`}
            >
              <ImageWithFallback src={image} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      </Modal>

      <ReportModal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        targetType="listing"
        targetId={listing.id}
        targetLabel={listing.title}
      />
    </div>
  );
}

function Detail({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-line bg-surface px-4 py-3.5">
      <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-bone">
        <Icon size={15} />
      </span>
      <div>
        <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">{label}</p>
        <p className="mt-0.5 text-sm font-medium">{value}</p>
      </div>
    </div>
  );
}
