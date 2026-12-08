import ListingCard from './ListingCard.jsx';
import { ListingCardSkeleton } from '../ui/Skeleton.jsx';
import EmptyState from '../ui/EmptyState.jsx';

export default function ListingGrid({
  listings = [],
  loading = false,
  skeletonCount = 6,
  emptyTitle = 'No gear found',
  emptyDescription = 'Try a different search, category or location.',
  emptyAction,
  emptyIcon,
  linkSearch = '',
  className = '',
}) {
  if (loading) {
    return (
      <div className={`grid gap-5 sm:grid-cols-2 xl:grid-cols-3 ${className}`}>
        {Array.from({ length: skeletonCount }).map((_, index) => (
          <ListingCardSkeleton key={index} />
        ))}
      </div>
    );
  }

  if (!listings.length) {
    return (
      <EmptyState
        icon={emptyIcon}
        title={emptyTitle}
        description={emptyDescription}
        action={emptyAction}
      />
    );
  }

  return (
    <div className={`grid gap-5 sm:grid-cols-2 xl:grid-cols-3 ${className}`}>
      {listings.map((listing) => (
        <ListingCard key={listing.id} listing={listing} linkSearch={linkSearch} />
      ))}
    </div>
  );
}
