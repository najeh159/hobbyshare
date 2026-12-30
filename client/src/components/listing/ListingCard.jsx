import { Link } from 'react-router-dom';
import { MapPin } from 'lucide-react';
import Avatar from '../ui/Avatar.jsx';
import Price from '../ui/Price.jsx';
import ImageWithFallback from '../ui/ImageWithFallback.jsx';
import FavoriteButton from '../ui/FavoriteButton.jsx';
import { categoryLabel, conditionLabel } from '../../lib/constants.js';

function isNew(createdAt) {
  if (!createdAt) return false;
  return Date.now() - new Date(createdAt).getTime() < 7 * 86400000;
}

export default function ListingCard({ listing, onFavoriteChange, linkSearch = '' }) {
  const ownerFirstName = listing.owner?.name?.split(' ')[0];
  return (
    <Link
      to={`/item/${listing.id}${linkSearch}`}
      className="group flex h-full flex-col overflow-hidden rounded-3xl border border-line/80 bg-surface shadow-soft transition duration-300 hover:-translate-y-1 hover:shadow-lift"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-line/60">
        <ImageWithFallback
          src={listing.images?.[0]}
          alt={listing.title}
          className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.035]"
        />
        <span className="absolute start-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-ink shadow-sm backdrop-blur">
          {categoryLabel(listing.category)}
        </span>
        {isNew(listing.createdAt) && (
          <span className="absolute end-3 top-3 rounded-full bg-lime px-2.5 py-1 text-[11px] font-bold text-ink shadow-sm">
                New
          </span>
        )}
        <FavoriteButton
          listingId={listing.id}
          initialFavorite={listing.isFavorite}
          initialCount={listing.favoriteCount}
          onToggle={onFavoriteChange}
          floating
        />
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="line-clamp-2 font-display text-[17px] font-semibold leading-snug">
          {listing.title}
        </h3>
        <p className="mt-1.5 flex items-center gap-1 text-[13px] text-muted">
          <MapPin size={13} className="shrink-0" />
          {listing.location?.city}
          {listing.location?.country ? `, ${listing.location.country}` : ''}
        </p>

        <div className="mt-auto flex items-end justify-between gap-3 border-t border-line/60 pt-4">
          <div>
            <Price
              amount={listing.dailyPrice}
              currency={listing.currency}
                 suffix=" / day"
              className="font-display text-lg font-semibold"
            />
                <p className="mt-0.5 text-[11px] text-muted">Condition: {conditionLabel(listing.condition)}</p>
          </div>
          {listing.owner && (
            <div className="flex items-center gap-1.5 pb-0.5">
              <Avatar name={listing.owner.name} src={listing.owner.avatar} size="xs" />
              <span className="max-w-20 truncate text-xs font-medium text-muted">
                {ownerFirstName}
              </span>
            </div>
          )}
        </div>
      </div>
    </Link>
  );
}
