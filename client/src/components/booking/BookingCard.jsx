import { Link } from 'react-router-dom';
import { CalendarDays, MapPin, MessageSquare } from 'lucide-react';
import Avatar from '../ui/Avatar.jsx';
import Price from '../ui/Price.jsx';
import StatusBadge from '../ui/StatusBadge.jsx';
import ImageWithFallback from '../ui/ImageWithFallback.jsx';
import { formatDateRange } from '../../lib/dates.js';

export default function BookingCard({ booking, role = 'renter', actions, footer, className = '' }) {
  const counterpart = role === 'owner' ? booking.renter : booking.owner;
  const counterpartLabel = role === 'owner' ? 'Requested by' : 'Owner';

  return (
    <article className={`rounded-3xl border border-line bg-surface p-4 shadow-soft sm:p-5 ${className}`}>
      <div className="flex flex-col gap-4 sm:flex-row">
        <Link
          to={booking.listing ? `/item/${booking.listing.id}` : '#'}
          className="group relative h-28 w-full shrink-0 overflow-hidden rounded-2xl bg-line/60 sm:h-24 sm:w-28"
        >
          <ImageWithFallback
            src={booking.listing?.image}
            alt={booking.listing?.title || 'Listing'}
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          />
        </Link>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
                {counterpartLabel}
              </p>
              <div className="mt-1 flex items-center gap-2">
                {counterpart && (
                  <Avatar name={counterpart.name} src={counterpart.avatar} size="xs" />
                )}
                <span className="truncate text-sm font-medium">{counterpart?.name || 'HobbyShare user'}</span>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-end gap-1.5">
              {booking.unreadMessages > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-lime px-2 py-0.5 text-[10px] font-bold text-ink">
                  <MessageSquare size={10} /> {booking.unreadMessages} new
                </span>
              )}
              <StatusBadge status={booking.status} />
            </div>
          </div>

          <Link
            to={booking.listing ? `/item/${booking.listing.id}` : '#'}
            className="mt-2 block truncate font-display text-[16px] font-semibold tracking-tight transition hover:underline"
          >
            {booking.listing?.title || 'Listing no longer available'}
          </Link>

          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays size={13} />
              {formatDateRange(booking.startDate, booking.endDate)}
            </span>
            <span>
              {booking.days} {booking.days === 1 ? 'day' : 'days'}
            </span>
            {booking.listing?.location?.city && (
              <span className="inline-flex items-center gap-1">
                <MapPin size={12} /> {booking.listing.location.city}
              </span>
            )}
          </div>
        </div>

        <div className="flex shrink-0 flex-row items-center justify-between gap-3 border-t border-line/70 pt-3 sm:w-32 sm:flex-col sm:items-end sm:justify-start sm:border-l sm:border-t-0 sm:pl-4 sm:pt-0">
          <div className="text-left sm:text-right">
            <p className="text-[10px] uppercase tracking-[0.12em] text-muted">Total</p>
            <Price
              amount={booking.totalPrice}
              currency={booking.currency}
              className="font-display text-lg font-semibold"
            />
          </div>
          {actions && <div className="flex flex-wrap justify-end gap-2">{actions}</div>}
        </div>
      </div>
      {footer}
    </article>
  );
}
