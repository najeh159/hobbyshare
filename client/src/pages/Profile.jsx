import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  CalendarDays,
  Clock,
  Flag,
  MapPin,
  MessageSquareQuote,
  Package,
  ShieldCheck,
  Star,
  UserX,
} from 'lucide-react';
import Avatar from '../components/ui/Avatar.jsx';
import Rating from '../components/ui/Rating.jsx';
import Price from '../components/ui/Price.jsx';
import Button, { buttonClass } from '../components/ui/Button.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import { Skeleton } from '../components/ui/Skeleton.jsx';
import ImageWithFallback from '../components/ui/ImageWithFallback.jsx';
import ReportModal from '../components/reports/ReportModal.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../lib/api.js';
import { useSeo } from '../lib/seo.js';
import { formatDate, toDateOnly } from '../lib/dates.js';

export default function Profile() {
  const { id } = useParams();
  const { user: currentUser } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('listings');
  const [reportOpen, setReportOpen] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const profile = data?.user;

  useSeo({
    title: profile ? `${profile.name} · HobbyShare` : 'Member profile · HobbyShare',
    description: profile
      ? `See the gear ${profile.name} rents out${profile.location?.city ? ` in ${profile.location.city}` : ''} and their reviews on HobbyShare.`
      : 'View a HobbyShare member profile.',
    image: profile?.avatar || '',
    noindex: true,
  });

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setData(null);
    setTab('listings');

    api
      .get(`/users/${id}`)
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, reloadKey]);

  if (loading) {
    return (
      <div className="container-page py-10">
        <div className="grid gap-8 lg:grid-cols-[320px_1fr]">
          <Skeleton className="h-96 rounded-4xl" />
          <div className="space-y-4">
            <Skeleton className="h-20 w-2/3 rounded-2xl" />
            <Skeleton className="h-64 w-full rounded-4xl" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !data?.user) {
    return (
      <div className="container-page py-16">
        <EmptyState
          icon={UserX}
          title="This profile is not available"
          description={error || 'The member may have removed their account.'}
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Link to="/explore" className={buttonClass('dark', 'md')}>
                Explore gear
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

  const { user, listings, reviews } = data;
  const isMe = currentUser?.id === user.id;
  const firstName = user.name?.split(' ')[0] || 'This member';
  const memberSince = user.createdAt ? formatDate(toDateOnly(user.createdAt), { short: true }) : null;

  return (
    <div className="container-page py-8 lg:py-12">
      <div className="grid gap-6 lg:grid-cols-[330px_minmax(0,1fr)] lg:gap-8">
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="card overflow-hidden">
            <div className="relative h-28 bg-lime">
              <div className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full bg-white/30 blur-2xl" />
              <span className="absolute right-4 top-4 rounded-full bg-ink/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-ink/70">
                Member profile
              </span>
            </div>

            <div className="px-6 pb-6">
              <div className="-mt-12 flex items-end justify-between">
                <Avatar
                  name={user.name}
                  src={user.avatar}
                  size="xl"
                  className="border-4 border-surface shadow-soft"
                />
                {isMe ? (
                  <Link to="/dashboard?tab=settings" className={buttonClass('outline', 'sm')}>
                    Edit profile
                  </Link>
                ) : (
                  <div className="flex items-center gap-2">
                    {currentUser && (
                      <button
                        type="button"
                        onClick={() => setReportOpen(true)}
                        className="grid h-9 w-9 place-items-center rounded-full border border-line text-muted transition hover:border-danger/30 hover:text-danger"
                        aria-label="Report this profile"
                      >
                        <Flag size={14} />
                      </button>
                    )}
                    <Link to="/explore" className={buttonClass('dark', 'sm')}>
                      Browse gear
                    </Link>
                  </div>
                )}
              </div>

              <h1 className="mt-4 font-display text-2xl font-semibold tracking-[-0.02em]">{user.name}</h1>
              {user.emailVerified && (
                <span className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-lime-soft px-2.5 py-1 text-[11px] font-semibold text-ink">
                  <ShieldCheck size={12} /> Verified email
                </span>
              )}
              <p className="mt-1 flex items-center gap-1.5 text-sm text-muted">
                <MapPin size={14} />
                {user.location?.city ? `${user.location.city}, ${user.location.country}` : 'Location not shared'}
              </p>

              <div className="mt-3">
                <Rating value={user.rating} count={user.reviewCount} size={14} />
              </div>

              {user.response?.label && (
                <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-bone px-2.5 py-1 text-[11px] font-medium text-muted">
                  <Clock size={12} /> {user.response.label}
                </p>
              )}

              {user.bio && (
                <p className="mt-4 text-sm leading-6 text-ink/75">{user.bio}</p>
              )}

              <dl className="mt-5 grid grid-cols-3 gap-2 border-t border-line/70 pt-4 text-center">
                <div>
                  <dt className="text-[10px] font-medium uppercase tracking-[0.1em] text-muted">Listings</dt>
                  <dd className="mt-0.5 font-display text-xl font-semibold">{user.listingCount || 0}</dd>
                </div>
                <div>
                  <dt className="text-[10px] font-medium uppercase tracking-[0.1em] text-muted">Reviews</dt>
                  <dd className="mt-0.5 font-display text-xl font-semibold">{user.reviewCount || 0}</dd>
                </div>
                <div>
                  <dt className="text-[10px] font-medium uppercase tracking-[0.1em] text-muted">Rentals</dt>
                  <dd className="mt-0.5 font-display text-xl font-semibold">{user.completedRentals || 0}</dd>
                </div>
              </dl>

              {memberSince && (
                <p className="mt-4 flex items-center gap-1.5 border-t border-line/70 pt-4 text-[11px] text-muted">
                  <CalendarDays size={13} /> On HobbyShare since {memberSince}
                </p>
              )}
            </div>
          </div>

          <div className="mt-4 rounded-2xl border border-line bg-white/50 p-4 text-[11px] leading-5 text-muted">
            Completed rentals can leave one review. Reviews are public and tied to a real rental.
          </div>
        </aside>

        <div className="min-w-0">
          <div className="flex gap-1 rounded-2xl border border-line bg-surface p-1.5">
            <button
              type="button"
              onClick={() => setTab('listings')}
              className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition ${
                tab === 'listings' ? 'bg-ink text-bone' : 'text-muted hover:bg-bone hover:text-ink'
              }`}
            >
              <Package size={15} />
              Listings
              <span
                className={`grid h-4 min-w-4 place-items-center rounded-full px-1 text-[10px] font-bold ${
                  tab === 'listings' ? 'bg-lime text-ink' : 'bg-ink/[0.07] text-ink/60'
                }`}
              >
                {listings.length}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setTab('reviews')}
              className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition ${
                tab === 'reviews' ? 'bg-ink text-bone' : 'text-muted hover:bg-bone hover:text-ink'
              }`}
            >
              <Star size={15} />
              Reviews
              <span
                className={`grid h-4 min-w-4 place-items-center rounded-full px-1 text-[10px] font-bold ${
                  tab === 'reviews' ? 'bg-lime text-ink' : 'bg-ink/[0.07] text-ink/60'
                }`}
              >
                {reviews.length}
              </span>
            </button>
          </div>

          {tab === 'listings' && (
            <section className="mt-6">
              {!listings.length ? (
                <EmptyState
                  icon={Package}
                  title={isMe ? 'You have not listed any gear yet' : `${firstName} has no listings yet`}
                  description={
                    isMe
                      ? 'Share the equipment you already own and start earning from it.'
                      : 'Check back soon — new gear is added every week.'
                  }
                  action={
                    isMe ? (
                      <Link to="/create-listing" className={buttonClass('primary', 'md')}>
                        Create a listing
                      </Link>
                    ) : (
                      <Link to="/explore" className={buttonClass('dark', 'md')}>
                        Explore other gear
                      </Link>
                    )
                  }
                />
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  {listings.map((listing) => (
                    <Link
                      key={listing.id}
                      to={`/item/${listing.id}`}
                      className="group overflow-hidden rounded-3xl border border-line bg-surface shadow-soft transition duration-300 hover:-translate-y-0.5 hover:shadow-lift"
                    >
                      <div className="relative aspect-[16/10] overflow-hidden bg-line/50">
                        <ImageWithFallback
                          src={listing.images?.[0]}
                          alt={listing.title}
                          className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
                        />
                        <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-semibold backdrop-blur">
                          {listing.category}
                        </span>
                      </div>
                      <div className="p-4">
                        <h3 className="line-clamp-1 font-display text-[15px] font-semibold">{listing.title}</h3>
                        <p className="mt-1 flex items-center gap-1 text-[11px] text-muted">
                          <MapPin size={11} /> {listing.location.city}, {listing.location.country}
                        </p>
                        <div className="mt-3 flex items-center justify-between border-t border-line/60 pt-3">
                          <Price
                            amount={listing.dailyPrice}
                            currency={listing.currency}
                            suffix=" / day"
                            className="font-display text-base font-semibold"
                          />
                          <span className="text-[11px] font-medium text-muted">{listing.condition}</span>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </section>
          )}

          {tab === 'reviews' && (
            <section className="mt-6">
              {!reviews.length ? (
                <EmptyState
                  icon={MessageSquareQuote}
                  title="No reviews yet"
                  description={`Reviews from completed rentals with ${firstName} will show up here.`}
                />
              ) : (
                <div className="space-y-3">
                  {reviews.map((review) => (
                    <article key={review.id} className="rounded-3xl border border-line bg-surface p-5">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-center gap-3">
                          <Avatar
                            name={review.author?.name || 'HobbyShare member'}
                            src={review.author?.avatar}
                            size="sm"
                          />
                          <div>
                            <p className="text-sm font-semibold">
                              {review.author?.name || 'HobbyShare member'}
                            </p>
                            <p className="text-[11px] text-muted">
                              {review.authorRole === 'owner' ? 'Renter review · ' : ''}
                              {review.author?.location?.city
                                ? `${review.author.location.city} · `
                                : ''}
                              {formatDate(review.createdAt, { short: true })}
                            </p>
                          </div>
                        </div>
                        <Rating value={review.rating} size={12} showValue={false} />
                      </div>
                      <p className="mt-3 text-sm leading-6 text-ink/80">{review.comment}</p>
                    </article>
                  ))}
                </div>
              )}
            </section>
          )}
        </div>
      </div>

      <ReportModal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        targetType="user"
        targetId={user.id}
        targetLabel={user.name}
      />
    </div>
  );
}
