import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useCurrency } from '../../context/CurrencyContext.jsx';
import { addDaysISO, formatMonth, getMonthGrid, monthRange, rangesOverlap, todayISO } from '../../lib/dates.js';

function statusFor(iso, today, from, to, bookedRanges, blockedRanges) {
  if (iso < today) return 'past';
  if (from && iso < from) return 'blocked';
  if (to && iso > to) return 'blocked';
  if (bookedRanges.some((range) => rangesOverlap(iso, iso, range.startDate, range.endDate))) {
    return 'booked';
  }
  if (blockedRanges.some((range) => rangesOverlap(iso, iso, range.startDate, range.endDate))) {
    return 'ownerBlocked';
  }
  return 'available';
}

const CELL_CLASSES = {
  available: 'bg-lime-soft/70 text-ink font-medium',
  booked: 'bg-ink/[0.07] text-muted line-through',
  ownerBlocked: 'bg-[#F6E7D8] text-[#8A5C00]',
  blocked: 'text-muted/35',
  past: 'text-muted/30',
};

export default function AvailabilityCalendar({
  from,
  to,
  bookedRanges = [],
  blockedRanges = [],
  className = '',
}) {
  const { currency } = useCurrency();
  const today = todayISO();
  const rangeStart = from && from > today ? from : today;
  const rangeEnd = to || addDaysISO(today, 90);
  const months = useMemo(() => monthRange(rangeStart, rangeEnd), [rangeStart, rangeEnd]);
  const [monthIndex, setMonthIndex] = useState(0);

  useEffect(() => {
    setMonthIndex(0);
  }, [from, to]);

  const month = months[Math.min(monthIndex, months.length - 1)] || { year: new Date().getUTCFullYear(), month: new Date().getUTCMonth() };
  const cells = getMonthGrid(month.year, month.month);

  return (
    <div className={className}>
      <div className="rounded-3xl border border-line bg-surface p-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-lg font-semibold">Availability</h3>
            <p className="mt-0.5 text-xs text-muted">
              Green days are free; grey days are booked or unavailable.
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setMonthIndex((value) => Math.max(0, value - 1))}
              disabled={monthIndex <= 0}
              className="grid h-8 w-8 place-items-center rounded-full border border-line transition hover:border-ink/25 disabled:opacity-35"
              aria-label="Previous month"
            >
              <ChevronLeft size={15} />
            </button>
            <button
              type="button"
              onClick={() => setMonthIndex((value) => Math.min(months.length - 1, value + 1))}
              disabled={monthIndex >= months.length - 1}
              className="grid h-8 w-8 place-items-center rounded-full border border-line transition hover:border-ink/25 disabled:opacity-35"
              aria-label="Next month"
            >
              <ChevronRight size={15} />
            </button>
          </div>
        </div>

        <p className="mt-4 text-sm font-semibold">{formatMonth(month.year, month.month)}</p>

        <div className="mt-2 grid grid-cols-7 gap-1 text-center">
          {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((day, index) => (
            <span key={`${day}-${index}`} className="py-1 text-[10px] font-semibold uppercase tracking-wide text-muted">
              {day}
            </span>
          ))}
          {cells.map((cell) => {
            if (!cell.inMonth) return <span key={cell.iso} />;
            const state = statusFor(cell.iso, today, from, to, bookedRanges, blockedRanges);
            return (
              <span
                key={cell.iso}
                className={`grid aspect-square place-items-center rounded-xl text-xs ${CELL_CLASSES[state]}`}
                title={
                  state === 'available'
                    ? 'Available'
                    : state === 'booked'
                      ? 'Already booked'
                      : state === 'ownerBlocked'
                        ? 'Blocked by the owner'
                        : 'Unavailable'
                }
              >
                {cell.day}
              </span>
            );
          })}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-line/70 pt-3 text-[11px] text-muted">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-lime" /> Available
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-ink/20" /> Booked
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#E7C9A8]" /> Blocked by owner
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-line" /> Unavailable
          </span>
        </div>
      </div>
      <p className="mt-2 px-1 text-[11px] text-muted">
        Prices in {currency}. Availability windows are set by the owner.
      </p>
    </div>
  );
}
