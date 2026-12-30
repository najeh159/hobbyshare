import { Link, useNavigate } from 'react-router-dom';
import {
  Bell,
  CalendarCheck2,
  CheckCheck,
  MessageSquare,
  Package,
  Star,
  Trash2,
} from 'lucide-react';
import EmptyState from '../components/ui/EmptyState.jsx';
import Button from '../components/ui/Button.jsx';
import { buttonClass } from '../components/ui/Button.jsx';
import { useNotifications } from '../context/NotificationContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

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
  return new Date(value).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export default function Notifications() {
  const { notifications, unreadCount, loading, markRead, markAllRead, clearRead } = useNotifications();
  const { toast } = useToast();
  const navigate = useNavigate();

  async function open(item) {
    if (!item.read) {
      try {
        await markRead(item.id);
      } catch {
        // Navigation still works.
      }
    }
    navigate(item.link || '/dashboard');
  }

  async function run(action, successMessage) {
    try {
      await action();
      toast.success(successMessage);
    } catch (error) {
      toast.error(error.message);
    }
  }

  return (
    <div className="container-page max-w-3xl py-8 lg:py-12">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="eyebrow">Activity</span>
          <h1 className="mt-2 font-display text-4xl font-semibold sm:text-5xl">
            Notifications
          </h1>
          <p className="mt-2 text-sm text-muted">
            {unreadCount > 0
              ? `You have ${unreadCount} new notification${unreadCount === 1 ? '' : 's'}.`
              : 'Requests, messages, and reviews will appear here.'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {unreadCount > 0 && (
            <Button
              variant="outline"
              size="sm"
              icon={CheckCheck}
              onClick={() => run(markAllRead, 'All notifications marked as read.')}
            >
              Mark all as read
            </Button>
          )}
          <Button
            variant="ghost"
            size="sm"
            icon={Trash2}
            onClick={() => run(clearRead, 'All read notifications have been deleted.')}
          >
            Delete read
          </Button>
        </div>
      </div>

      <div className="mt-7 space-y-2">
        {loading && !notifications.length ? (
          <div className="space-y-2">
            {[0, 1, 2].map((row) => (
              <div key={row} className="h-24 animate-pulse rounded-3xl bg-line/40" />
            ))}
          </div>
        ) : !notifications.length ? (
          <EmptyState
            icon={Bell}
            title="Nothing here"
            description="When someone requests your items or sends a message, you'll see it here."
            action={
              <Link to="/explore" className={buttonClass('primary', 'md')}>
                Explore items
              </Link>
            }
          />
        ) : (
          notifications.map((item) => {
            const Icon = TYPE_ICONS[item.type] || Bell;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => open(item)}
                className={`flex w-full items-start gap-3 rounded-3xl border px-4 py-4 text-start shadow-soft transition hover:-translate-y-0.5 hover:shadow-lift ${
                  item.read ? 'border-line bg-surface' : 'border-lime-dark/40 bg-lime-soft/40'
                }`}
              >
                <span className="mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-surface">
                  <Icon size={16} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-start justify-between gap-3">
                    <span className="text-sm font-semibold">{item.title}</span>
                    {!item.read && (
                      <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-lime-dark" />
                    )}
                  </span>
                  {item.body && (
                    <span className="mt-1 block text-sm leading-6 text-muted">{item.body}</span>
                  )}
                  <span className="mt-1.5 block text-[11px] text-muted/80">
                    {relativeTime(item.createdAt)}
                  </span>
                </span>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
