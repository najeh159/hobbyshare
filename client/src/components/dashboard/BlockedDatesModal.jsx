import { useEffect, useState } from 'react';
import { CalendarOff, Plus, Trash2 } from 'lucide-react';
import Modal from '../ui/Modal.jsx';
import Button from '../ui/Button.jsx';
import { Input } from '../ui/Field.jsx';
import { api } from '../../lib/api.js';
import { useToast } from '../../context/ToastContext.jsx';
import { todayISO } from '../../lib/dates.js';

function blankRange(defaultDate) {
  return { startDate: defaultDate, endDate: defaultDate, note: '' };
}

export default function BlockedDatesModal({ open, listing, onClose, onSaved }) {
  const { toast } = useToast();
  const [ranges, setRanges] = useState([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open || !listing) return;
    setRanges(
      (listing.blockedRanges || []).map((range) => ({
        startDate: range.startDate,
        endDate: range.endDate,
        note: range.note || '',
      }))
    );
    setError('');
  }, [open, listing]);

  function update(index, field, value) {
    setRanges((current) =>
      current.map((range, i) => (i === index ? { ...range, [field]: value } : range))
    );
    setError('');
  }

  function addRange() {
    setRanges((current) => [...current, blankRange(listing?.availability?.from || todayISO())]);
  }

  function removeRange(index) {
    setRanges((current) => current.filter((_, i) => i !== index));
  }

  async function save() {
    const cleaned = ranges
      .map((range) => ({
        startDate: range.startDate,
        endDate: range.endDate,
        note: range.note.trim(),
      }))
      .filter((range) => range.startDate && range.endDate);

    for (const range of cleaned) {
      if (range.endDate < range.startDate) {
        setError('A blocked range cannot end before it starts.');
        return;
      }
    }

    const sorted = [...cleaned].sort((a, b) => a.startDate.localeCompare(b.startDate));
    for (let i = 1; i < sorted.length; i += 1) {
      if (sorted[i].startDate <= sorted[i - 1].endDate) {
        setError('Blocked ranges cannot overlap each other.');
        return;
      }
    }

    setBusy(true);
    setError('');
    try {
      const data = await api.put(`/listings/${listing.id}/blocked-dates`, { ranges: cleaned });
      toast.success('Blocked dates updated.');
      if (data.rejectedRequests > 0) {
        toast.info(
          `${data.rejectedRequests} overlapping pending request${data.rejectedRequests === 1 ? '' : 's'} were declined.`
        );
      }
      onSaved?.(data.listing);
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={busy ? () => {} : onClose}
      title="Block dates"
      description={
        listing
          ? `Make “${listing.title}” unavailable for specific days, holidays or repairs.`
          : undefined
      }
      size="md"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button icon={CalendarOff} loading={busy} onClick={save}>
            Save blocked dates
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        {!ranges.length ? (
          <div className="rounded-2xl border border-dashed border-line bg-bone/40 px-4 py-8 text-center">
            <CalendarOff size={22} className="mx-auto text-muted/60" />
            <p className="mt-2 text-sm font-semibold">No blocked dates</p>
            <p className="mx-auto mt-1 max-w-xs text-xs leading-5 text-muted">
              Your gear follows the availability window. Add blackout dates for trips, repairs or
              personal use.
            </p>
          </div>
        ) : (
          ranges.map((range, index) => (
            <div key={index} className="rounded-2xl border border-line bg-bone/30 p-3">
              <div className="grid gap-2 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
                    From
                  </span>
                  <Input
                    type="date"
                    value={range.startDate}
                    max={range.endDate || undefined}
                    onChange={(event) => update(index, 'startDate', event.target.value)}
                    className="h-10 text-sm"
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
                    Until
                  </span>
                  <Input
                    type="date"
                    value={range.endDate}
                    min={range.startDate || undefined}
                    onChange={(event) => update(index, 'endDate', event.target.value)}
                    className="h-10 text-sm"
                  />
                </label>
              </div>
              <div className="mt-2 flex items-center gap-2">
                <Input
                  value={range.note}
                  maxLength={120}
                  placeholder="Reason (optional, private)"
                  onChange={(event) => update(index, 'note', event.target.value)}
                  className="h-10 flex-1 text-sm"
                />
                <button
                  type="button"
                  onClick={() => removeRange(index)}
                  className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-muted transition hover:bg-danger-soft hover:text-danger"
                  aria-label="Remove blocked range"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
          ))
        )}

        <Button variant="outline" size="sm" icon={Plus} onClick={addRange}>
          Add date range
        </Button>

        {error && (
          <p className="rounded-xl bg-danger-soft px-3 py-2 text-xs font-medium text-danger">{error}</p>
        )}

        <p className="rounded-xl bg-lime-soft/60 px-3 py-2 text-[11px] leading-5 text-ink/75">
          Pending requests that overlap a newly blocked range are declined automatically. Accepted
          rentals must be resolved first.
        </p>
      </div>
    </Modal>
  );
}
