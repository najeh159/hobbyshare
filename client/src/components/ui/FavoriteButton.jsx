import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { api } from '../../lib/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';

export default function FavoriteButton({
  listingId,
  initialFavorite = false,
  initialCount = 0,
  showCount = false,
  floating = false,
  className = '',
  onToggle,
}) {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [favorite, setFavorite] = useState(initialFavorite);
  const [count, setCount] = useState(initialCount);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setFavorite(initialFavorite);
    setCount(initialCount);
  }, [listingId, initialFavorite, initialCount]);

  async function toggle(event) {
    event.preventDefault();
    event.stopPropagation();

    if (!user) {
      toast.info('Please log in to save items for later.');
      navigate('/login', { state: { from: location.pathname } });
      return;
    }

    const next = !favorite;
    setFavorite(next);
    setCount((value) => Math.max(0, value + (next ? 1 : -1)));
    setBusy(true);

    try {
      const data = await api.post(`/favorites/${listingId}`);
      setFavorite(data.favorited);
      setCount(data.favoriteCount);
      onToggle?.(data.favorited);
      if (data.favorited) toast.success('Item added to favorites.');
    } catch (error) {
      setFavorite(!next);
      setCount((value) => Math.max(0, value + (next ? -1 : 1)));
      toast.error(error.message);
    } finally {
      setBusy(false);
    }
  }

  if (floating) {
    return (
      <button
        type="button"
        onClick={toggle}
        disabled={busy}
        aria-label={favorite ? 'Remove from favorites' : 'Save to favorites'}
        aria-pressed={favorite}
        className={`absolute bottom-3 end-3 z-10 grid h-9 w-9 place-items-center rounded-full border border-white/70 shadow-sm backdrop-blur transition hover:scale-105 disabled:opacity-60 ${
          favorite ? 'bg-ink text-lime' : 'bg-white/90 text-ink hover:bg-white'
        } ${className}`}
      >
        <Heart size={16} fill={favorite ? 'currentColor' : 'none'} />
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={busy}
      aria-pressed={favorite}
      className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-medium transition disabled:opacity-60 ${
        favorite
          ? 'border-ink bg-ink text-bone'
          : 'border-line bg-surface text-ink hover:border-ink/25'
      } ${className}`}
    >
      <Heart size={14} fill={favorite ? 'currentColor' : 'none'} />
      {favorite ? 'Saved' : 'Save'}
      {showCount && <span className="opacity-60">{count}</span>}
    </button>
  );
}
