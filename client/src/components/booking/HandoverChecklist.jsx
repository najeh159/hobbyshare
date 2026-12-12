import { useState } from 'react';
import { Check, ClipboardCheck, Loader2 } from 'lucide-react';
import { api } from '../../lib/api.js';
import { useToast } from '../../context/ToastContext.jsx';
import { HANDOVER_CHECKLISTS } from '../../lib/constants.js';

export default function HandoverChecklist({ booking, role = 'renter', onChanged }) {
  const { toast } = useToast();
  const [busy, setBusy] = useState('');
  const items = HANDOVER_CHECKLISTS[role] || [];
  const done = booking?.handover?.[role] || {};
  const completed = items.filter((item) => done[item.key]).length;
  const label = role === 'owner' ? 'Your handover checklist' : 'Your pick-up checklist';

  async function toggle(item) {
    if (busy) return;
    setBusy(item.key);
    try {
      await api.patch(`/bookings/${booking.id}/handover`, {
        item: item.key,
        done: !done[item.key],
      });
      await onChanged?.();
    } catch (error) {
      toast.error(error.message);
    } finally {
      setBusy('');
    }
  }

  return (
    <details
      className="group mt-4 rounded-2xl border border-line/80 bg-bone/40 px-4 py-3"
    >
      <summary className="flex cursor-pointer list-none items-center gap-2 text-xs font-semibold [&::-webkit-details-marker]:hidden">
        <ClipboardCheck size={15} className="shrink-0 text-ink" />
        <span className="flex-1">{label}</span>
        <span
          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
            completed === items.length ? 'bg-lime text-ink' : 'bg-ink/[0.07] text-ink/60'
          }`}
        >
          {completed}/{items.length}
        </span>
      </summary>

      <ul className="mt-3 space-y-1 border-t border-line/70 pt-2">
        {items.map((item) => {
          const checked = Boolean(done[item.key]);
          return (
            <li key={item.key}>
              <button
                type="button"
                onClick={() => toggle(item)}
                disabled={Boolean(busy)}
                className="flex w-full items-start gap-2.5 rounded-xl px-1 py-2 text-left transition hover:bg-surface/70 disabled:opacity-60"
                aria-pressed={checked}
              >
                <span
                  className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md border transition ${
                    checked ? 'border-ink bg-ink text-lime' : 'border-line bg-surface text-transparent'
                  }`}
                >
                  {busy === item.key ? (
                    <Loader2 size={12} className="animate-spin text-ink" />
                  ) : (
                    <Check size={12} strokeWidth={3} />
                  )}
                </span>
                <span
                  className={`text-[12px] leading-5 ${
                    checked ? 'text-muted line-through' : 'text-ink/80'
                  }`}
                >
                  {item.label}
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <p className="mt-1 border-t border-line/60 pt-2 text-[10px] leading-4 text-muted">
        Each side ticks their own list. This is a shared record of what was agreed, not a contract
        and not proof of condition.
      </p>
    </details>
  );
}
