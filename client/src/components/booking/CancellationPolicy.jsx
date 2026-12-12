import { ChevronDown, ShieldCheck } from 'lucide-react';
import { CANCELLATION_POLICY } from '../../lib/constants.js';

export default function CancellationPolicy({ className = '' }) {
  return (
    <details className={`group rounded-2xl border border-line bg-bone/40 px-4 py-3 ${className}`}>
      <summary className="flex cursor-pointer list-none items-center gap-2 text-[11px] font-medium text-muted [&::-webkit-details-marker]:hidden">
        <ShieldCheck size={14} className="shrink-0 text-ink" />
        <span className="flex-1">{CANCELLATION_POLICY.summary}</span>
        <ChevronDown
          size={14}
          className="shrink-0 transition group-open:rotate-180"
          aria-hidden="true"
        />
      </summary>
      <ul className="mt-3 space-y-2 border-t border-line/70 pt-3 text-[11px] leading-5 text-muted">
        {CANCELLATION_POLICY.points.map((point) => (
          <li key={point} className="flex gap-2">
            <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-ink/30" />
            <span>{point}</span>
          </li>
        ))}
      </ul>
    </details>
  );
}
