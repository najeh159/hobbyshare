import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bell,
  CalendarCheck2,
  CheckCheck,
  MessageSquare,
  Package,
  Star,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useNotifications } from '../../context/NotificationContext.jsx';

const TYPE_ICONS = {
  booking: CalendarCheck2,
  message: MessageSquare,
  review: Star,
  listing: Package,
  system: Bell,
};

function relativeTime(value) {
  if (!value) return '';
  const diff = Date.now() - new Date(value).getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? '' : 's'} ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} day${days === 1 ? '' : 's'} ago`;
  return new Date(value).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

export default function NotificationBell() {
  const { user } = useAuth();
  const { notifications, unreadCount, markRead, markAllRead, refresh } = useNotifications();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const handleClick = (event) => {
      if (ref.current && !ref.current.contains(event.target)) setOpen(false);
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  if (!user) return null;

  async function openNotification(notification) {
    setOpen(false);
    if (!notification.read) {
      try {
        await markRead(notification.id);
      } catch {
        // Navigation should still work if marking read fails.
      }
    }
    navigate(notification.link || '/dashboard');
  }

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => {
          setOpen((value) => !value);
          if (!open) refresh();
        }}
        className="relative grid h-9 w-9 place-items-center rounded-full border border-line bg-white/60 text-ink transition hover:border-ink/20"
        aria-label={unreadCount ? `Notifications, ${unreadCount} unread` : 'Notifications'}
        aria-expanded={open}
      >
        <Bell size={17} />
        {unreadCount > 0 && (
          <span className="absolute -end-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-danger px-1 text-[10px] font-bold text-white">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute end-0 mt-2 w-[calc(100vw-2rem)] max-w-sm overflow-hidden rounded-2xl border border-line bg-surface shadow-lift animate-pop-in">
          <div className="flex items-center justify-between border-b border-line/70 px-4 py-3">
            <p className="text-sm font-semibold">Notifications</p>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => markAllRead().catch(() => {})}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-muted transition hover:text-ink"
              >
                <CheckCheck size={12} /> Mark all as read
              </button>
            )}
          </div>

          <div className="max-h-[22rem] overflow-y-auto">
            {!notifications.length ? (
              <div className="px-4 py-10 text-center">
                <Bell size={22} className="mx-auto text-muted/50" />
                <p className="mt-2 text-sm font-medium">No new notifications</p>
                <p className="mt-1 text-xs text-muted">Your rental updates will appear here.</p>
              </div>
            ) : (
              notifications.map((notification) => {
                const Icon = TYPE_ICONS[notification.type] || Bell;
                return (
                  <button
                    key={notification.id}
                    type="button"
                    onClick={() => openNotification(notification)}
                    className={`flex w-full items-start gap-3 border-b border-line/50 px-4 py-3 text-start transition hover:bg-bone/70 ${
                      notification.read ? '' : 'bg-lime-soft/40'
                    }`}
                  >
                    <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-bone">
                      <Icon size={14} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-start justify-between gap-2">
                        <span className="text-[13px] font-semibold leading-5">{notification.title}</span>
                        {!notification.read && (
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-lime-dark" />
                        )}
                      </span>
                      {notification.body && (
                        <span className="mt-0.5 line-clamp-2 block text-xs leading-5 text-muted">
                          {notification.body}
                        </span>
                      )}
                      <span className="mt-1 block text-[10px] text-muted/80">
                        {relativeTime(notification.createdAt)}
                      </span>
                    </span>
                  </button>
                );
              })
            )}
          </div>

          <Link
            to="/notifications"
            onClick={() => setOpen(false)}
            className="block border-t border-line/70 px-4 py-3 text-center text-xs font-semibold transition hover:bg-bone"
          >
            See all notifications
          </Link>
        </div>
      )}
    </div>
  );
}
