import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function Pagination({ page = 1, pages = 1, onChange }) {
  if (pages <= 1) return null;

  const numbers = [];
  const start = Math.max(1, Math.min(page - 1, pages - 2));
  for (let i = start; i <= Math.min(pages, start + 2); i += 1) numbers.push(i);

  return (
    <nav className="mt-10 flex items-center justify-center gap-2" aria-label="تنقّل بين الصفحات">
      <button
        type="button"
        onClick={() => onChange(page - 1)}
        disabled={page <= 1}
        className="grid h-10 w-10 place-items-center rounded-full border border-line bg-surface transition hover:border-ink/30 disabled:opacity-40"
        aria-label="الصفحة اللي قبل"
      >
        <ChevronLeft size={16} />
      </button>
      {numbers.map((number) => (
        <button
          key={number}
          type="button"
          onClick={() => onChange(number)}
          className={`h-10 w-10 rounded-full text-sm font-semibold transition ${
            number === page
              ? 'bg-ink text-bone'
              : 'border border-line bg-surface hover:border-ink/30'
          }`}
          aria-current={number === page ? 'page' : undefined}
        >
          {number}
        </button>
      ))}
      <button
        type="button"
        onClick={() => onChange(page + 1)}
        disabled={page >= pages}
        className="grid h-10 w-10 place-items-center rounded-full border border-line bg-surface transition hover:border-ink/30 disabled:opacity-40"
        aria-label="الصفحة اللي بعد"
      >
        <ChevronRight size={16} />
      </button>
    </nav>
  );
}
