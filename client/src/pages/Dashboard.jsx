import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  CalendarCheck2,
  CalendarOff,
  CalendarPlus,
  Check,
  CheckCircle2,
  Clock,
  Eye,
  Heart,
  History,
  Inbox,
  MessageSquare,
  Package,
  PauseCircle,
  Pencil,
  PlayCircle,
  Plus,
  Settings,
  Star,
  Trash2,
} from 'lucide-react';
import EmptyState from '../components/ui/EmptyState.jsx';
import PageLoader from '../components/ui/Spinner.jsx';
import Button, { buttonClass } from '../components/ui/Button.jsx';
import Avatar from '../components/ui/Avatar.jsx';
import Price from '../components/ui/Price.jsx';
import Modal from '../components/ui/Modal.jsx';
import ImageWithFallback from '../components/ui/ImageWithFallback.jsx';
import BookingCard from '../components/booking/BookingCard.jsx';
import ReviewModal from '../components/booking/ReviewModal.jsx';
import MessageThread from '../components/booking/MessageThread.jsx';
import HandoverChecklist from '../components/booking/HandoverChecklist.jsx';
import ProfileSettings from '../components/dashboard/ProfileSettings.jsx';
import BlockedDatesModal from '../components/dashboard/BlockedDatesModal.jsx';
import ListingCard from '../components/listing/ListingCard.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { api } from '../lib/api.js';
import { downloadBookingIcs } from '../lib/ics.js';
import { categoryLabel } from '../lib/constants.js';

const TABS = [
  { id: 'listings', label: 'إعلاناتي', icon: Package },
  { id: 'saved', label: 'المفضّلة', icon: Heart },
  { id: 'messages', label: 'الرسائل', icon: MessageSquare },
  { id: 'requests', label: 'طلباتي', icon: Clock },
  { id: 'incoming', label: 'الطلبات الجاية', icon: Inbox },
  { id: 'active', label: 'كراء نشط', icon: CalendarCheck2 },
  { id: 'history', label: 'السجل', icon: History },
  { id: 'settings', label: 'إعدادات البروفايل', icon: Settings },
];

const TERMINAL = ['completed', 'rejected', 'cancelled'];

export default function Dashboard() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [listings, setListings] = useState([]);
  const [saved, setSaved] = useState([]);
  const [renterBookings, setRenterBookings] = useState([]);
  const [ownerBookings, setOwnerBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [busy, setBusy] = useState('');
  const [dialog, setDialog] = useState(null);
  const [dialogBusy, setDialogBusy] = useState(false);
  const [reviewTarget, setReviewTarget] = useState(null);
  const [messageBooking, setMessageBooking] = useState(null);
  const [blockedListing, setBlockedListing] = useState(null);

  const tabParam = searchParams.get('tab');
  const tab = TABS.some((item) => item.id === tabParam) ? tabParam : 'listings';

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const [listingsData, renterData, ownerData, savedData] = await Promise.all([
        api.get('/listings/mine'),
        api.get('/bookings/mine?role=renter'),
        api.get('/bookings/mine?role=owner'),
        api.get('/favorites'),
      ]);
      setListings(listingsData.listings);
      setRenterBookings(renterData.bookings);
      setOwnerBookings(ownerData.bookings);
      setSaved(savedData.listings);
      setLoadError('');
    } catch (error) {
      setLoadError(error.message);
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load, reloadKey]);

  const incomingPending = useMemo(
    () => ownerBookings.filter((booking) => booking.status === 'pending'),
    [ownerBookings]
  );

  const activeRentals = useMemo(
    () => [
      ...renterBookings.filter((b) => b.status === 'accepted').map((booking) => ({ booking, role: 'renter' })),
      ...ownerBookings.filter((b) => b.status === 'accepted').map((booking) => ({ booking, role: 'owner' })),
    ],
    [renterBookings, ownerBookings]
  );

  const history = useMemo(
    () =>
      [
        ...renterBookings.filter((b) => TERMINAL.includes(b.status)).map((booking) => ({ booking, role: 'renter' })),
        ...ownerBookings.filter((b) => TERMINAL.includes(b.status)).map((booking) => ({ booking, role: 'owner' })),
      ].sort((a, b) => new Date(b.booking.createdAt) - new Date(a.booking.createdAt)),
    [renterBookings, ownerBookings]
  );

  const completedCount = useMemo(
    () =>
      renterBookings.filter((b) => b.status === 'completed').length +
      ownerBookings.filter((b) => b.status === 'completed').length,
    [renterBookings, ownerBookings]
  );

  const reviewable = renterBookings.filter((b) => b.status === 'completed' && !b.hasReview);

  const conversations = useMemo(
    () =>
      [
        ...renterBookings.map((booking) => ({ booking, role: 'renter' })),
        ...ownerBookings.map((booking) => ({ booking, role: 'owner' })),
      ]
        .filter(({ booking }) => !['rejected', 'cancelled'].includes(booking.status))
        .sort((a, b) => new Date(b.booking.createdAt) - new Date(a.booking.createdAt)),
    [renterBookings, ownerBookings]
  );

  const bookingParam = searchParams.get('booking');

  useEffect(() => {
    if (!bookingParam) return;
    const found = [...renterBookings, ...ownerBookings].find((booking) => booking.id === bookingParam);
    if (found) setMessageBooking(found);
  }, [bookingParam, renterBookings, ownerBookings]);

  function changeTab(nextTab) {
    setSearchParams({ tab: nextTab }, { replace: true });
  }

  function closeMessages() {
    setMessageBooking(null);
    if (searchParams.get('booking')) {
      const next = new URLSearchParams(searchParams);
      next.delete('booking');
      setSearchParams(next, { replace: true });
    }
  }

  async function toggleListingStatus(listing) {
    const nextStatus = listing.status === 'active' ? 'paused' : 'active';
    setBusy(`status:${listing.id}`);
    try {
      await api.patch(`/listings/${listing.id}/status`, { status: nextStatus });
      toast.success(nextStatus === 'paused' ? 'الإعلان توقّف.' : 'الإعلان رجع مباشر.');
      await load(true);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setBusy('');
    }
  }

  const tabCounts = {
    listings: listings.length,
    saved: saved.length,
    messages: conversations.length,
    requests: renterBookings.filter((b) => ['pending', 'accepted'].includes(b.status)).length,
    incoming: incomingPending.length,
    active: activeRentals.length,
    history: history.length,
  };

  async function bookingAction(id, action, message) {
    setBusy(`${id}:${action}`);
    try {
      await api.patch(`/bookings/${id}/${action}`);
      toast.success(message);
      await load(true);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setBusy('');
    }
  }

  async function runDialogAction() {
    if (!dialog) return;
    setDialogBusy(true);
    try {
      if (dialog.kind === 'delete') {
        await api.delete(`/listings/${dialog.id}`);
        toast.success('الإعلان تحيّد.');
      } else if (dialog.kind === 'cancel') {
        await api.patch(`/bookings/${dialog.id}/cancel`);
        toast.success('الكراء تلغى.');
      } else if (dialog.kind === 'complete') {
        await api.patch(`/bookings/${dialog.id}/complete`);
        toast.success('الكراء تسجّل كمكمّل.');
      }
      setDialog(null);
      await load(true);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setDialogBusy(false);
    }
  }

  function askCancel(booking) {
    setDialog({
      kind: 'cancel',
      id: booking.id,
      title: 'تلغي الكراء هذا؟',
      description: `كراء «${booking.listing?.title || 'الحاجة هذي'}» باش يتلغى. ما ينجمش يترجّع بعد.`,
      confirmLabel: 'الغي الكراء',
      variant: 'danger',
    });
  }

  function askComplete(booking) {
    setDialog({
      kind: 'complete',
      id: booking.id,
      title: 'تسجّلو كمكمّل؟',
      description: 'أكّد اللي الحاجة رجعت. بعدها المستأجر ينجم يخلّي تقييم.',
      confirmLabel: 'سجّل كمكمّل',
      variant: 'dark',
    });
  }

  function askDelete(listing) {
    setDialog({
      kind: 'delete',
      id: listing.id,
      title: 'تحيّد الإعلان هذا؟',
      description: `«${listing.title}» باش يتحيّد من السوق. الإعلانات اللي عندها طلبات في الانتظار ولا كراء نشط ما ينجمش تتحيّد.`,
      confirmLabel: 'حيّد الإعلان',
      variant: 'danger',
    });
  }

  const messageButton = (booking) => (
    <Button
      variant="outline"
      size="sm"
      icon={MessageSquare}
      onClick={() => setMessageBooking(booking)}
    >
      راسل{booking.unreadMessages > 0 ? ` (${booking.unreadMessages})` : ''}
    </Button>
  );

  const calendarButton = (booking, role) => (
    <Button
      variant="outline"
      size="sm"
      icon={CalendarPlus}
      onClick={() => {
        if (!downloadBookingIcs(booking, role)) {
          toast.error('الكراء هذا ما عندوش تواريخ تتصدّر.');
        }
      }}
    >
      الروزنامة
    </Button>
  );

  const actionsFor = {
    pendingRenter: (booking) => (
      <>
        {messageButton(booking)}
        <Button
          variant="outline"
          size="sm"
          loading={busy === `${booking.id}:cancel`}
          onClick={() => askCancel(booking)}
        >
          الغي الطلب
        </Button>
      </>
    ),
    acceptedRenter: (booking) => (
      <>
        {messageButton(booking)}
        {calendarButton(booking, 'renter')}
        <Button variant="outline" size="sm" onClick={() => askCancel(booking)}>
          الغي الكراء
        </Button>
      </>
    ),
    review: (booking, role = 'renter') => (
      <Button size="sm" icon={Star} onClick={() => setReviewTarget({ booking, role })}>
        خلّي تقييم
      </Button>
    ),
    pendingOwner: (booking) => (
      <>
        {messageButton(booking)}
        <Button
          variant="outline"
          size="sm"
          loading={busy === `${booking.id}:reject`}
          onClick={() => bookingAction(booking.id, 'reject', 'الطلب ترفض.')}
        >
          ارفض
        </Button>
        <Button
          size="sm"
          icon={Check}
          loading={busy === `${booking.id}:accept`}
          onClick={() =>
            bookingAction(booking.id, 'accept', 'الطلب تقبل. تواريخ الكراء توّا محجوزة.')
          }
        >
          اقبل
        </Button>
      </>
    ),
    acceptedOwner: (booking) => (
      <>
        {messageButton(booking)}
        {calendarButton(booking, 'owner')}
        <Button variant="outline" size="sm" onClick={() => askCancel(booking)}>
          الغي
        </Button>
        <Button size="sm" icon={CheckCircle2} onClick={() => askComplete(booking)}>
          كمّل
        </Button>
      </>
    ),
  };

  if (loading) return <PageLoader label="نحمّل في لوحتك…" />;

  return (
    <div className="container-page py-8 lg:py-12">
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <span className="eyebrow">بلاصتك</span>
          <h1 className="mt-2 font-display text-4xl font-semibold tracking-[-0.04em] sm:text-5xl">
            لوحتي
          </h1>
          <p className="mt-2 flex items-center gap-2 text-sm text-muted">
            <Avatar name={user.name} src={user.avatar} size="xs" />
            {user.name} · {user.location?.city || 'زيد مدينتك'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to={`/profile/${user.id}`} className={buttonClass('outline', 'md')}>
            <Eye size={16} /> البروفايل العمومي
          </Link>
          <Link to="/create-listing" className={buttonClass('primary', 'md')}>
            <Plus size={16} /> إعلان جديد
          </Link>
        </div>
      </div>

      {loadError && (
        <div className="mt-6 flex flex-col items-start justify-between gap-3 rounded-3xl border border-danger/20 bg-danger-soft/50 px-5 py-4 sm:flex-row sm:items-center">
          <p className="text-sm text-danger">{loadError}</p>
          <Button variant="outline" size="sm" onClick={() => setReloadKey((key) => key + 1)}>
            عاود
          </Button>
        </div>
      )}

      <div className="mt-7 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="إعلاناتي" value={listings.length} icon={Package} />
        <StatCard label="كراء نشط" value={activeRentals.length} icon={CalendarCheck2} />
        <StatCard label="طلبات في الانتظار" value={incomingPending.length} icon={Inbox} highlight={incomingPending.length > 0} />
        <StatCard label="كراء مكمّل" value={completedCount} icon={CheckCircle2} />
      </div>

      <div className="no-scrollbar mt-7 flex gap-1 overflow-x-auto rounded-2xl border border-line bg-surface p-1.5">
        {TABS.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          const count = tabCounts[item.id];
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => changeTab(item.id)}
              className={`flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-semibold transition sm:px-4 ${
                active ? 'bg-ink text-bone' : 'text-muted hover:bg-bone hover:text-ink'
              }`}
            >
              <Icon size={15} />
              {item.label}
              {typeof count === 'number' && count > 0 && (
                <span
                  className={`grid h-4 min-w-4 place-items-center rounded-full px-1 text-[10px] font-bold ${
                    active ? 'bg-lime text-ink' : 'bg-ink/[0.07] text-ink/60'
                  }`}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="mt-8">
        {tab === 'listings' && (
          <section>
            <SectionHeader
              title="إعلاناتي"
              description="دبّر الحوايج اللي تشاركها، بدّل الأسعار ولا حيّد."
              action={
                <Link to="/create-listing" className={buttonClass('dark', 'sm')}>
                  <Plus size={14} /> زيد إعلان
                </Link>
              }
            />
            {!listings.length ? (
              <EmptyState
                icon={Package}
                title="مازلت ما حطّيتش حتى إعلان"
                description="حوّل الحوايج اللي في الخزانة لدخل زايد. ياخذ غير دقائق."
                action={
                  <Link to="/create-listing" className={buttonClass('primary', 'md')}>
                    حطّ أول إعلان
                  </Link>
                }
              />
            ) : (
              <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {listings.map((listing) => (
                  <article
                    key={listing.id}
                    className="overflow-hidden rounded-3xl border border-line bg-surface shadow-soft"
                  >
                    <div className="flex gap-4 p-4">
                      <Link to={`/item/${listing.id}`} className="shrink-0">
                        <ImageWithFallback
                          src={listing.images?.[0]}
                          alt={listing.title}
                          className="h-24 w-24 rounded-2xl object-cover"
                        />
                      </Link>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="rounded-full bg-lime-soft px-2 py-0.5 text-[10px] font-semibold">
                            {categoryLabel(listing.category)}
                          </span>
                          {listing.featured && (
                            <span className="rounded-full bg-ink px-2 py-0.5 text-[10px] font-semibold text-lime">
                              مختار
                            </span>
                          )}
                          {listing.status === 'paused' && (
                            <span className="rounded-full bg-[#FFF3D6] px-2 py-0.5 text-[10px] font-semibold text-[#8A5C00]">
                              موقّف
                            </span>
                          )}
                        </div>
                        <Link
                          to={`/item/${listing.id}`}
                          className="mt-1.5 line-clamp-2 block font-display text-[15px] font-semibold leading-snug hover:underline"
                        >
                          {listing.title}
                        </Link>
                        <p className="mt-1 truncate text-[11px] text-muted">
                          {listing.location.city}, {listing.location.country}
                        </p>
                        <p className="mt-1 flex items-center gap-3 text-[10px] text-muted">
                          <span className="inline-flex items-center gap-1">
                            <Eye size={11} /> {listing.views || 0} مشاهدة
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Heart size={11} /> {listing.favoriteCount || 0} مفضّلة
                          </span>
                        </p>
                        <Price
                          amount={listing.dailyPrice}
                          currency={listing.currency}
                          suffix=" / النهار"
                          className="mt-2 block font-display text-lg font-semibold"
                        />
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 border-t border-line/70 p-3">
                      <Link
                        to={`/listings/${listing.id}/edit`}
                        className={buttonClass('outline', 'sm', 'flex-1')}
                      >
                        <Pencil size={13} /> عدّل
                      </Link>
                      <button
                        type="button"
                        onClick={() => setBlockedListing(listing)}
                        className={buttonClass('ghost', 'sm')}
                        title="سدّ تواريخ"
                      >
                        <CalendarOff size={13} /> التواريخ
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleListingStatus(listing)}
                        disabled={busy === `status:${listing.id}`}
                        className="grid h-9 w-9 place-items-center rounded-full text-muted transition hover:bg-bone hover:text-ink disabled:opacity-50"
                        aria-label={listing.status === 'active' ? 'وقّف الإعلان' : 'شغّل الإعلان'}
                        title={listing.status === 'active' ? 'وقّف الإعلان' : 'شغّل الإعلان'}
                      >
                        {listing.status === 'active' ? <PauseCircle size={15} /> : <PlayCircle size={15} />}
                      </button>
                      <button
                        type="button"
                        onClick={() => askDelete(listing)}
                        className="grid h-9 w-9 place-items-center rounded-full text-muted transition hover:bg-danger-soft hover:text-danger"
                        aria-label={`حيّد ${listing.title}`}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {tab === 'saved' && (
          <section>
            <SectionHeader
              title="المفضّلة"
              description="كل حاجة حطّيتها في المفضّلة. تعاونك تقارن قبل ما تطلب تواريخ."
              action={
                <Link to="/explore" className={buttonClass('dark', 'sm')}>
                  قلّب أكثر
                </Link>
              }
            />
            {!saved.length ? (
              <EmptyState
                icon={Heart}
                className="mt-5"
                title="ما فمّاش حوايج في المفضّلة"
                description="اضغط على القلب في أي إعلان باش تحفظو هنا للبعد."
                action={
                  <Link to="/explore" className={buttonClass('primary', 'md')}>
                    قلّب في السوق
                  </Link>
                }
              />
            ) : (
              <div className="mt-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {saved.map((listing) => (
                  <ListingCard
                    key={listing.id}
                    listing={listing}
                    onFavoriteChange={(favorited) => {
                      if (!favorited) {
                        setSaved((current) => current.filter((item) => item.id !== listing.id));
                      }
                    }}
                  />
                ))}
              </div>
            )}
          </section>
        )}

        {tab === 'messages' && (
          <section>
            <SectionHeader
              title="الرسائل"
              description="محادثة خاصة لكل كراء. اتّفقو على تفاصيل التسليم بلا ما تشاركو أرقام التليفون."
            />
            {!conversations.length ? (
              <EmptyState
                icon={MessageSquare}
                className="mt-5"
                title="ما فمّاش محادثات"
                description="كيف ما تطلب حاجة ولا توصلك طلب، تنجم تراسل الطرف الآخر من هنا."
                action={
                  <Link to="/explore" className={buttonClass('primary', 'md')}>
                    لقى حاجة تكرّيها
                  </Link>
                }
              />
            ) : (
              <div className="mt-5 space-y-3">
                {conversations.map(({ booking, role }) => (
                  <BookingCard
                    key={`${role}-${booking.id}`}
                    booking={booking}
                    role={role}
                    actions={messageButton(booking)}
                  />
                ))}
              </div>
            )}
          </section>
        )}

        {tab === 'requests' && (
          <section>
            <SectionHeader
              title="طلبات الكراء متاعي"
              description="تابع الطلبات اللي بعثتها لأصحاب الحوايج والغِها ما دامت في الانتظار ولا نشطة."
            />
            {reviewable.length > 0 && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-lime-soft/70 px-4 py-3 text-sm">
                <span>
                  عندك {reviewable.length} كراء مكمّل يستنّى في تقييم.
                </span>
                <button
                  type="button"
                  onClick={() => setReviewTarget({ booking: reviewable[0], role: 'renter' })}
                  className="btn btn-dark btn-sm"
                >
                  <Star size={14} /> خلّي تقييم
                </button>
              </div>
            )}
            {!renterBookings.length ? (
              <EmptyState
                icon={Clock}
                title="ما فمّاش طلبات"
                description="لقى حاجة تحب تجرّبها وابعث أول طلب كراء."
                action={
                  <Link to="/explore" className={buttonClass('primary', 'md')}>
                    قلّب على حوايج
                  </Link>
                }
              />
            ) : (
              <div className="mt-5 space-y-3">
                {renterBookings.map((booking) => (
                  <BookingCard
                    key={booking.id}
                    booking={booking}
                    role="renter"
                    actions={
                      <>
                        {booking.status === 'pending' && actionsFor.pendingRenter(booking)}
                        {booking.status === 'accepted' && actionsFor.acceptedRenter(booking)}
                        {booking.status === 'completed' && !booking.hasReview && actionsFor.review(booking)}
                      </>
                    }
                  />
                ))}
              </div>
            )}
          </section>
        )}

        {tab === 'incoming' && (
          <section>
            <SectionHeader
              title="الطلبات الجاية"
              description="اقبل الطلب باش تأكّد التواريخ. القبول يرفض وحدو الطلبات المتعارضة اللي في الانتظار."
            />
            {!incomingPending.length ? (
              <EmptyState
                icon={Inbox}
                className="mt-5"
                title="ما فمّاش طلبات في الانتظار"
                description="كيف واحد يطلب يكرّي حوايجك، يظهر هنا بالتواريخ والتوتال."
                action={
                  listings.length ? null : (
                    <Link to="/create-listing" className={buttonClass('primary', 'md')}>
                      حطّ حوايج للكراء
                    </Link>
                  )
                }
              />
            ) : (
              <div className="mt-5 space-y-3">
                {incomingPending.map((booking) => (
                  <BookingCard
                    key={booking.id}
                    booking={booking}
                    role="owner"
                    actions={actionsFor.pendingOwner(booking)}
                  />
                ))}
              </div>
            )}
          </section>
        )}

        {tab === 'active' && (
          <section>
            <SectionHeader
              title="الكراء النشط"
              description="الكراءات المقبولة كمستأجر ولا كصاحب حاجة. صاحب الحاجة ينجم يسجّل الكراء مكمّل كيف ترجع الحاجة."
            />
            {!activeRentals.length ? (
              <EmptyState
                icon={CalendarCheck2}
                title="ما فمّاش كراء نشط"
                description="الحجوزات المقبولة تظهر هنا بتواريخ التسليم والتوتال."
                action={
                  <Link to="/explore" className={buttonClass('primary', 'md')}>
                    لقى حاجة تكرّيها
                  </Link>
                }
              />
            ) : (
              <div className="mt-5 space-y-6">
                {activeRentals.some((item) => item.role === 'renter') && (
                  <div>
                    <h3 className="mb-3 text-xs font-semibold uppercase tracking-[0.14em] text-muted">
                      انتَ تكرّي
                    </h3>
                    <div className="space-y-3">
                      {activeRentals
                        .filter((item) => item.role === 'renter')
                        .map(({ booking }) => (
                          <BookingCard
                            key={`renter-${booking.id}`}
                            booking={booking}
                            role="renter"
                            actions={actionsFor.acceptedRenter(booking)}
                            footer={
                              <HandoverChecklist
                                booking={booking}
                                role="renter"
                                onChanged={() => load(true)}
                              />
                            }
                          />
                        ))}
                    </div>
                  </div>
                )}

                {activeRentals.some((item) => item.role === 'owner') && (
                  <div>
                    <h3 className="mb-3 text-xs font-semibold uppercase tracking-[0.14em] text-muted">
                      حوايجك برّا
                    </h3>
                    <div className="space-y-3">
                      {activeRentals
                        .filter((item) => item.role === 'owner')
                        .map(({ booking }) => (
                          <BookingCard
                            key={`owner-${booking.id}`}
                            booking={booking}
                            role="owner"
                            actions={actionsFor.acceptedOwner(booking)}
                            footer={
                              <HandoverChecklist
                                booking={booking}
                                role="owner"
                                onChanged={() => load(true)}
                              />
                            }
                          />
                        ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>
        )}

        {tab === 'history' && (
          <section>
            <SectionHeader
              title="سجل الكراء"
              description="الكراء المكمّل، المرفوض والملغي. الكراء المكمّل ينجم يتقيّم مرة وحدة."
            />
            {!history.length ? (
              <EmptyState
                icon={History}
                title="ما فمّاش سجل"
                description="الكراءات اللي كمّلت والطلبات القديمة تتحفظ هنا."
              />
            ) : (
              <div className="mt-5 space-y-3">
                {history.map(({ booking, role }) => (
                  <BookingCard
                    key={`${role}-${booking.id}`}
                    booking={booking}
                    role={role}
                    actions={
                      booking.status === 'completed' && !booking.hasReview
                        ? actionsFor.review(booking, role)
                        : null
                    }
                  />
                ))}
              </div>
            )}
          </section>
        )}

        {tab === 'settings' && <ProfileSettings />}
      </div>

      <Modal
        open={Boolean(dialog)}
        onClose={() => (dialogBusy ? null : setDialog(null))}
        title={dialog?.title}
        description={dialog?.description}
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setDialog(null)} disabled={dialogBusy}>
              خلّيه
            </Button>
            <Button
              variant={dialog?.variant === 'danger' ? 'danger' : 'dark'}
              loading={dialogBusy}
              onClick={runDialogAction}
            >
              {dialog?.confirmLabel || 'أكّد'}
            </Button>
          </>
        }
      >
        <div className="rounded-2xl bg-bone/70 px-4 py-3 text-xs leading-5 text-muted">
          {dialog?.kind === 'delete'
            ? 'الحوايج اللي عندها حجوزات في الانتظار ولا نشطة ما تنجمش تتحيّد. حلّ الطلبات هذي الأول.'
            : dialog?.kind === 'complete'
              ? 'سجّلو مكمّل غير بعد ما ترجع الحاجة. هذا يفتح التقييمات.'
              : 'الإلغاء نهائي للكراء هذا. الحاجة ترجع متاحة للتواريخ هذي.'}
        </div>
      </Modal>

      <ReviewModal
        open={Boolean(reviewTarget)}
        booking={reviewTarget?.booking}
        role={reviewTarget?.role}
        onClose={() => setReviewTarget(null)}
        onSubmitted={() => load(true)}
      />

      <MessageThread
        open={Boolean(messageBooking)}
        booking={messageBooking}
        onClose={closeMessages}
      />

      <BlockedDatesModal
        open={Boolean(blockedListing)}
        listing={blockedListing}
        onClose={() => setBlockedListing(null)}
        onSaved={() => {
          setBlockedListing(null);
          load(true);
        }}
      />
    </div>
  );
}

function StatCard({ label, value, icon: Icon, highlight = false }) {
  return (
    <div
      className={`rounded-2xl border p-4 sm:p-5 ${
        highlight ? 'border-lime-dark/40 bg-lime-soft/70' : 'border-line bg-surface'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] font-medium text-muted">{label}</p>
        <Icon size={15} className="text-muted" />
      </div>
      <p className="mt-2 font-display text-3xl font-semibold tracking-tight">{value}</p>
    </div>
  );
}

function SectionHeader({ title, description, action }) {
  return (
    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
      <div>
        <h2 className="font-display text-2xl font-semibold tracking-[-0.02em]">{title}</h2>
        {description && <p className="mt-1 max-w-2xl text-sm leading-6 text-muted">{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
