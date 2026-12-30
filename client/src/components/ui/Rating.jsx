import { Star } from 'lucide-react';

export default function Rating({ value = 0, count, size = 14, className = '', showValue = true }) {
  const rounded = Math.round(Number(value) || 0);
  return (
    <span className={`inline-flex items-center gap-1.5 ${className}`}>
      <span className="flex items-center gap-0.5" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            size={size}
            className={star <= rounded ? 'fill-ink text-ink' : 'fill-transparent text-line'}
            strokeWidth={1.7}
            aria-label={
              star <= rounded
                ? 'Rated ' + star + ' out of 5'
                : 'Not rated'
            }
          />
        ))}
      </span>
      {showValue && (
        <span className="text-xs font-medium text-muted">
          {value ? Number(value).toFixed(1) : 'New'}
          {typeof count === 'number' && count > 0 && ` (${count})`}
        </span>
      )}
    </span>
  );
}
