import { useCallback, useEffect, useRef, useState } from 'react';
import { Loader2, MessageSquare, Send } from 'lucide-react';
import Modal from '../ui/Modal.jsx';
import Avatar from '../ui/Avatar.jsx';
import Button from '../ui/Button.jsx';
import { api } from '../../lib/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { formatDateRange } from '../../lib/dates.js';

const STATUS_LABELS = {
  pending: 'Pending',
  accepted: 'Accepted',
  rejected: 'Rejected',
  cancelled: 'Cancelled',
  completed: 'Completed',
};

function formatTime(value) {
  if (!value) return '';
  return new Date(value).toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function MessageThread({ open, booking, onClose }) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);
  const scrollRef = useRef(null);

  const load = useCallback(async ({ silent = false } = {}) => {
    if (!booking?.id) return;
    if (!silent) setLoading(true);
    try {
      const data = await api.get(`/bookings/${booking.id}/messages`);
      setMessages(data.messages);
      setError('');
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      if (!silent) setLoading(false);
    }
  }, [booking?.id]);

  useEffect(() => {
    if (!open || !booking?.id) return undefined;
    load();
    const timer = window.setInterval(() => load({ silent: true }), 12000);
    return () => window.clearInterval(timer);
  }, [open, booking?.id, load]);

  useEffect(() => {
    if (open) {
      setBody('');
      window.setTimeout(() => {
        if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
      }, 50);
    }
  }, [open, booking?.id]);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages.length]);

  const isOwner = booking && user?.id === booking.owner?.id;
  const counterpart = isOwner ? booking?.renter : booking?.owner;
  const closed = booking && ['rejected', 'cancelled'].includes(booking.status);

  async function send(event) {
    event.preventDefault();
    const text = body.trim();
    if (!text || sending || closed) return;
    setSending(true);
    try {
      const data = await api.post(`/bookings/${booking.id}/messages`, { body: text });
      setMessages((current) => [...current, data.message]);
      setBody('');
    } catch (sendError) {
      toast.error(sendError.message);
    } finally {
      setSending(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Messages"
      description={
        booking
          ? `${booking.listing?.title || 'Rental'} · ${formatDateRange(booking.startDate, booking.endDate)}`
          : undefined
      }
      size="lg"
    >
      {booking && (
        <div className="flex h-[60vh] max-h-[560px] flex-col overflow-hidden rounded-2xl border border-line bg-bone/30">
          <div className="flex items-center gap-3 border-b border-line/70 bg-surface px-4 py-3">
            {counterpart && (
              <Avatar name={counterpart.name} src={counterpart.avatar} size="sm" />
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{counterpart?.name || 'HobbyShare Member'}</p>
              <p className="truncate text-[11px] text-muted">
                {isOwner ? 'Renter' : 'Owner'} · Please keep the delivery details in the chat
              </p>
            </div>
            <span className="rounded-full bg-lime-soft px-2.5 py-1 text-[10px] font-semibold">
              {STATUS_LABELS[booking.status] || booking.status}
            </span>
          </div>

          <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
            {loading ? (
              <div className="flex h-full items-center justify-center text-muted">
                <Loader2 size={20} className="animate-spin" />
              </div>
            ) : error ? (
              <p className="rounded-xl bg-danger-soft px-3 py-2 text-xs text-danger">{error}</p>
            ) : !messages.length ? (
              <div className="flex h-full flex-col items-center justify-center px-6 text-center">
                <span className="grid h-12 w-12 place-items-center rounded-full bg-surface">
                  <MessageSquare size={20} className="text-muted" />
                </span>
                <p className="mt-3 text-sm font-semibold">Start the conversation</p>
                <p className="mt-1 max-w-xs text-xs leading-5 text-muted">
                  Agree on a time and place for the delivery. Never share payment details outside the platform.
                </p>
              </div>
            ) : (
              messages.map((message) => {
                const mine = message.sender?.id === user?.id;
                return (
                  <div key={message.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[82%] ${mine ? 'items-end' : 'items-start'}`}>
                      <div
                        className={`rounded-2xl px-3.5 py-2.5 text-sm leading-6 ${
                          mine
                            ? 'rounded-ee-md bg-ink text-bone'
                            : 'rounded-es-md border border-line bg-surface text-ink'
                        }`}
                      >
                        {message.body}
                      </div>
                      <p className={`mt-1 text-[10px] text-muted ${mine ? 'text-end' : ''}`}>
                        {mine ? 'You' : message.sender?.name?.split(' ')[0] || 'Them'} ·{' '}
                        {formatTime(message.createdAt)}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {closed ? (
            <div className="border-t border-line/70 bg-surface px-4 py-3 text-center text-xs text-muted">
              This rental is {STATUS_LABELS[booking.status] || booking.status}. Messages are closed.
            </div>
          ) : (
            <form onSubmit={send} className="flex items-end gap-2 border-t border-line/70 bg-surface p-3">
              <textarea
                value={body}
                onChange={(event) => setBody(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey) {
                    event.preventDefault();
                    send(event);
                  }
                }}
                rows={1}
                maxLength={2000}
                placeholder="Type a message…"
                className="max-h-32 min-h-11 flex-1 resize-none rounded-2xl border border-line bg-bone/40 px-3.5 py-3 text-sm outline-none transition focus:border-ink/30 focus:ring-4 focus:ring-lime/25"
              />
              <Button type="submit" icon={Send} loading={sending} disabled={!body.trim()}>
                Send
              </Button>
            </form>
          )}
        </div>
      )}
    </Modal>
  );
}
