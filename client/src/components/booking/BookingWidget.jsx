import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CalendarCheck2, CheckCircle2, Info, PauseCircle, ShieldCheck } from 'lucide-react';
import Button from '../ui/Button.jsx';
import Modal from '../ui/Modal.jsx';
import Price from '../ui/Price.jsx';
import Avatar from '../ui/Avatar.jsx';
import ImageWithFallback from '../ui/ImageWithFallback.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { api } from '../../lib/api.js';
import { addDaysISO, daysInclusive, formatDate, rangesOverlap, todayISO } from '../../lib/dates.js';

export default function BookingWidget({
  listing,
  bookedRanges = [],
  blockedRanges = [],
  initialStart = '',
  initialEnd = '',
  onBooked,
}) {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const today = todayISO();
  const minStart = listing.availability?.from && listing.availability.from > today
    ? listing.availability.from
    : today;
  const maxDate = listing.availability?.to || addDaysISO(today, 180);

  const [startDate, setStartDate] = useState(initialStart);
  const [endDate, setEndDate] = useState(initialEnd);
  const [error, setError] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [successOpen, setSuccessOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [createdBooking, setCreatedBooking] = useState(null);

  const days = daysInclusive(startDate, endDate);
  const total = days > 0 ? Number((listing.dailyPrice * days).toFixed(2)) : 0;
  const isOwner = user?.id === listing.ownerId;
  const ownerFirstName = listing.owner?.name?.split(' ')[0] || 'the owner';

  function validate() {
    if (!startDate || !endDate) return 'Choose your pick-up and return dates.';
    if (endDate < startDate) return 'The return date must be on or after the pick-up date.';
    if (startDate < minStart) return 'Choose a start date within the availability window.';
    if (endDate > maxDate) return 'Your return date is outside the availability window.';
    const overlap = bookedRanges.some((range) =>
      rangesOverlap(startDate, endDate, range.startDate, range.endDate)
    );
    if (overlap) return 'Those dates overlap an existing booking. Try another window.';
    const ownerBlocked = blockedRanges.some((range) =>
      rangesOverlap(startDate, endDate, range.startDate, range.endDate)
    );
    if (ownerBlocked) return 'The owner has blocked those dates. Try another window.';
    return '';
  }

  function handleRequest() {
    if (!user) {
      navigate('/login', { state: { from: `/item/${listing.id}` } });
      return;
    }
    const message = validate();
    if (message) {
      setError(message);
      return;
    }
    setError('');
    setConfirmOpen(true);
  }

  async function submitRequest() {
    const message = validate();
    if (message) {
      setError(message);
      setConfirmOpen(false);
      return;
    }
    setSubmitting(true);
    try {
      const data = await api.post('/bookings', {
        listingId: listing.id,
        startDate,
        endDate,
      });
      setCreatedBooking(data.booking);
      setConfirmOpen(false);
      setSuccessOpen(true);
      toast.success('Rental request sent to the owner.');
      onBooked?.();
    } catch (requestError) {
      setConfirmOpen(false);
      setError(requestError.message);
      toast.error(requestError.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <aside className="rounded-3xl border border-line bg-surface p-6 shadow-lift">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="eyebrow">Rent from {ownerFirstName}</p>
            <Price
              amount={listing.dailyPrice}
              currency={listing.currency}
              className="mt-2 block font-display text-3xl font-semibold tracking-tight"
              suffix=" / day"
            />
          </div>
          {listing.owner && <Avatar name={listing.owner.name} src={listing.owner.avatar} size="md" />}
        </div>

        {isOwner ? (
          <div className="mt-6 rounded-2xl border border-line bg-bone/60 p-4">
            <p className="flex items-center gap-2 text-sm font-semibold">
              <ShieldCheck size={16} /> This is your listing
            </p>
            <p className="mt-1 text-xs leading-5 text-muted">
              Manage requests and dates from your dashboard.
            </p>
            <div className="mt-4 flex flex-col gap-2">
              <Link to={`/listings/${listing.id}/edit`} className="btn btn-dark btn-md w-full">
                Edit listing
              </Link>
              <Link to="/dashboard?tab=incoming" className="btn btn-outline btn-md w-full">
                View incoming requests
              </Link>
            </div>
          </div>
        ) : listing.status !== 'active' ? (
          <div className="mt-6 rounded-2xl border border-line bg-bone/60 p-4">
            <p className="flex items-center gap-2 text-sm font-semibold">
              <PauseCircle size={16} /> Listing paused
            </p>
            <p className="mt-1 text-xs leading-5 text-muted">
              The owner has paused new requests for this item. It will return to the marketplace when
              they reactivate it.
            </p>
            {listing.owner && (
              <Link
                to={`/profile/${listing.ownerId}`}
                className="mt-4 inline-flex text-xs font-semibold underline-offset-4 hover:underline"
              >
                View the owner’s profile
              </Link>
            )}
          </div>
        ) : (
          <>
            <div className="mt-6 grid grid-cols-2 gap-2">
              <label className="rounded-2xl border border-line bg-bone/40 px-3 py-2 transition focus-within:border-ink/30 focus-within:ring-4 focus-within:ring-lime/25">
                <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
                  Pick-up
                </span>
                <input
                  type="date"
                  value={startDate}
                  min={minStart}
                  max={maxDate}
                  onChange={(event) => {
                    const value = event.target.value;
                    setStartDate(value);
                    setError('');
                    if (endDate && endDate < value) setEndDate(value);
                  }}
                  className="w-full bg-transparent pt-0.5 text-sm font-medium outline-none"
                  aria-label="Pick-up date"
                />
              </label>
              <label className="rounded-2xl border border-line bg-bone/40 px-3 py-2 transition focus-within:border-ink/30 focus-within:ring-4 focus-within:ring-lime/25">
                <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
                  Return
                </span>
                <input
                  type="date"
                  value={endDate}
                  min={startDate || minStart}
                  max={maxDate}
                  onChange={(event) => {
                    setEndDate(event.target.value);
                    setError('');
                  }}
                  className="w-full bg-transparent pt-0.5 text-sm font-medium outline-none"
                  aria-label="Return date"
                />
              </label>
            </div>

            <div className="mt-4 space-y-2.5 rounded-2xl bg-bone/60 p-4 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted">
                  <Price amount={listing.dailyPrice} currency={listing.currency} />
                  {days > 0 ? (
                    <>
                      {' '}
                      × {days} {days === 1 ? 'day' : 'days'}
                    </>
                  ) : (
                    ' / day'
                  )}
                </span>
                {days > 0 && (
                  <Price amount={total} currency={listing.currency} className="font-medium" />
                )}
              </div>
              <div className="flex items-center justify-between text-muted">
                <span>Service fee</span>
                <span className="font-medium text-ink">Free</span>
              </div>
              <div className="flex items-center justify-between border-t border-line pt-2.5">
                <span className="font-medium">Total</span>
                {days > 0 ? (
                  <Price
                    amount={total}
                    currency={listing.currency}
                    className="font-display text-xl font-semibold"
                  />
                ) : (
                  <span className="text-xs text-muted">Select dates</span>
                )}
              </div>
            </div>

            {error && (
              <p className="mt-3 rounded-xl bg-danger-soft px-3 py-2 text-xs font-medium text-danger">
                {error}
              </p>
            )}

            <Button onClick={handleRequest} size="lg" className="mt-4 w-full" icon={CalendarCheck2}>
              Request rental
            </Button>

            <p className="mt-3 flex items-start gap-1.5 text-[11px] leading-4 text-muted">
              <Info size={13} className="mt-0.5 shrink-0" />
              You won’t be charged by HobbyShare. The owner accepts your request first; payment and
              handover are arranged directly with them.
            </p>
          </>
        )}

        <div className="mt-5 flex items-center gap-2 border-t border-line/70 pt-4 text-[11px] text-muted">
          <ShieldCheck size={14} className="text-ink" />
          Free cancellation while your request is pending.
        </div>
      </aside>

      <Modal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Review your request"
        description="No payment is taken here. Check the dates and send your request to the owner."
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmOpen(false)}>
              Go back
            </Button>
            <Button loading={submitting} onClick={submitRequest} icon={CheckCircle2}>
              Send request
            </Button>
          </>
        }
      >
        <div className="flex items-center gap-3 rounded-2xl border border-line bg-bone/40 p-3">
          <ImageWithFallback
            src={listing.images?.[0]}
            alt={listing.title}
            className="h-14 w-14 rounded-xl object-cover"
          />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{listing.title}</p>
            <p className="truncate text-xs text-muted">
              {listing.location?.city}, {listing.location?.country}
            </p>
          </div>
        </div>

        <dl className="mt-4 space-y-2 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted">Pick-up</dt>
            <dd className="font-medium">{formatDate(startDate, { short: true })}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted">Return</dt>
            <dd className="font-medium">{formatDate(endDate, { short: true })}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted">Duration</dt>
            <dd className="font-medium">
              {days} {days === 1 ? 'day' : 'days'}
            </dd>
          </div>
          <div className="flex justify-between border-t border-line pt-2">
            <dt className="font-medium">Total (payable to owner)</dt>
            <dd>
              <Price
                amount={total}
                currency={listing.currency}
                className="font-display text-lg font-semibold"
              />
            </dd>
          </div>
        </dl>

        <p className="mt-4 rounded-xl bg-lime-soft/70 px-3 py-2 text-[11px] leading-5 text-ink/80">
          HobbyShare does not process payments. The owner will accept or decline your request, then
          you arrange payment, any deposit and the handover directly. The total shown is the rental
          price for the selected dates.
        </p>
      </Modal>

      <Modal
        open={successOpen}
        onClose={() => setSuccessOpen(false)}
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setSuccessOpen(false)}>
              Keep browsing
            </Button>
            <Link to="/dashboard?tab=requests" className="btn btn-dark btn-md">
              View my requests
            </Link>
          </>
        }
      >
        <div className="flex flex-col items-center py-2 text-center">
          <span className="grid h-16 w-16 place-items-center rounded-full bg-lime-soft">
            <CheckCircle2 size={32} className="text-ink" />
          </span>
          <h2 className="mt-5 font-display text-2xl font-semibold">Request sent!</h2>
          <p className="mt-2 max-w-xs text-sm leading-6 text-muted">
            {ownerFirstName} will review your dates. You can follow the status from your dashboard —
            nothing has been charged.
          </p>
          {createdBooking && (
            <div className="mt-5 w-full rounded-2xl bg-bone/70 p-4 text-left text-sm">
              <div className="flex justify-between py-1">
                <span className="text-muted">Dates</span>
                <span className="font-medium">
                  {formatDate(createdBooking.startDate, { short: true })} –{' '}
                  {formatDate(createdBooking.endDate, { short: true })}
                </span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-muted">Total</span>
                <Price
                  amount={createdBooking.totalPrice}
                  currency={createdBooking.currency}
                  className="font-semibold"
                />
              </div>
              <div className="flex justify-between py-1">
                <span className="text-muted">Status</span>
                <span className="rounded-full bg-[#FFF3D6] px-2 py-0.5 text-[11px] font-semibold text-[#8A5C00]">
                  Pending
                </span>
              </div>
            </div>
          )}
        </div>
      </Modal>
    </>
  );
}
