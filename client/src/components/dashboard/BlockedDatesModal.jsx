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
        setError('الفترة المسدودة ما تنجمش تنتهي قبل ما تبدا.');
        return;
      }
    }

    const sorted = [...cleaned].sort((a, b) => a.startDate.localeCompare(b.startDate));
    for (let i = 1; i < sorted.length; i += 1) {
      if (sorted[i].startDate <= sorted[i - 1].endDate) {
        setError('الفترات المسدودة ما ينجموش يتعارضو مع بعضهم.');
        return;
      }
    }

    setBusy(true);
    setError('');
    try {
      const data = await api.put(`/listings/${listing.id}/blocked-dates`, { ranges: cleaned });
      toast.success('التواريخ المسدودة تحدّثت.');
      if (data.rejectedRequests > 0) {
        toast.info(
          `${data.rejectedRequests} ${data.rejectedRequests === 1 ? 'طلب' : 'طلبات'} في الانتظار متعارض ترفض.`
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
      title="سدّ تواريخ"
      description={
        listing
          ? `خلّي «${listing.title}» ما تتوفرش في أيام معيّنة، عطلات ولا تصليح.`
          : undefined
      }
      size="md"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            الغي
          </Button>
          <Button icon={CalendarOff} loading={busy} onClick={save}>
            احفظ التواريخ المسدودة
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        {!ranges.length ? (
          <div className="rounded-2xl border border-dashed border-line bg-bone/40 px-4 py-8 text-center">
            <CalendarOff size={22} className="mx-auto text-muted/60" />
            <p className="mt-2 text-sm font-semibold">ما فمّاش تواريخ مسدودة</p>
            <p className="mx-auto mt-1 max-w-xs text-xs leading-5 text-muted">
              حوايجك تتبع مدة التوفر. زيد أيام مسدودة للسفر، التصليح ولا الاستعمال الشخصي.
            </p>
          </div>
        ) : (
          ranges.map((range, index) => (
            <div key={index} className="rounded-2xl border border-line bg-bone/30 p-3">
              <div className="grid gap-2 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1 block text-[10px] font-semibold text-muted">من</span>
                  <Input
                    type="date"
                    value={range.startDate}
                    max={range.endDate || undefined}
                    onChange={(event) => update(index, 'startDate', event.target.value)}
                    className="h-10 text-sm"
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-[10px] font-semibold text-muted">لحدود</span>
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
                  placeholder="السبب (اختياري، خاص)"
                  onChange={(event) => update(index, 'note', event.target.value)}
                  className="h-10 flex-1 text-sm"
                />
                <button
                  type="button"
                  onClick={() => removeRange(index)}
                  className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-muted transition hover:bg-danger-soft hover:text-danger"
                  aria-label="حيّد الفترة المسدودة"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
          ))
        )}

        <Button variant="outline" size="sm" icon={Plus} onClick={addRange}>
          زيد فترة
        </Button>

        {error && (
          <p className="rounded-xl bg-danger-soft px-3 py-2 text-xs font-medium text-danger">{error}</p>
        )}

        <p className="rounded-xl bg-lime-soft/60 px-3 py-2 text-[11px] leading-5 text-ink/75">
          الطلبات في الانتظار اللي تتعارض مع فترة جديدة تترفض تلقائيًا. الكراءات المقبولة لازم
          تتحلّ الأول.
        </p>
      </div>
    </Modal>
  );
}
