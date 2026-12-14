import { useCategories } from '../../context/CategoryContext.jsx';

export default function CategoryChips({ value = '', onChange, className = '' }) {
  const { categories } = useCategories();
  const items = [
    { value: '', label: 'كل الحوايج' },
    ...categories.map((c) => ({ value: c.value, label: c.label || c.value })),
  ];
  return (
    <div className={`no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1 ${className}`}>
      {items.map((item) => {
        const active = value === item.value;
        return (
          <button
            key={item.value || 'all'}
            type="button"
            onClick={() => onChange?.(item.value)}
            className={`shrink-0 rounded-full border px-4 py-2 text-xs font-semibold transition ${
              active
                ? 'border-ink bg-ink text-bone'
                : 'border-line bg-surface text-ink/75 hover:border-ink/25 hover:text-ink'
            }`}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
