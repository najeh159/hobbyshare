import { RotateCcw } from 'lucide-react';
import { Field, Input, Select } from '../ui/Field.jsx';
import { useCategories } from '../../context/CategoryContext.jsx';
import { SORT_OPTIONS } from '../../lib/constants.js';
import { todayISO } from '../../lib/dates.js';

export default function ExploreFilters({ filters, onChange, onClear, activeCount = 0 }) {
  const { categories } = useCategories();

  return (
    <div className="space-y-6">
      <div>
        <div className="mb-2.5 flex items-center justify-between">
          <h3 className="text-sm font-semibold">النوع</h3>
          {activeCount > 0 && (
            <button
              type="button"
              onClick={onClear}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-muted transition hover:text-ink"
            >
              <RotateCcw size={11} /> رجّع
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => onChange({ category: '' })}
            className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
              !filters.category
                ? 'border-ink bg-ink text-bone'
                : 'border-line bg-surface hover:border-ink/25'
            }`}
          >
            الكل
          </button>
          {categories.map((category) => (
            <button
              key={category.value}
              type="button"
              onClick={() => onChange({ category: category.value })}
              className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                filters.category === category.value
                  ? 'border-ink bg-ink text-bone'
                  : 'border-line bg-surface hover:border-ink/25'
              }`}
            >
              {category.label || category.value}
            </button>
          ))}
        </div>
      </div>

      <div className="h-px bg-line/80" />

      <Field label="المدينة" htmlFor="filter-city">
        <Input
          id="filter-city"
          value={filters.city || ''}
          onChange={(event) => onChange({ city: event.target.value })}
          placeholder="جربة، مدنين، تونس…"
        />
      </Field>

      <div>
        <h3 className="mb-2 text-sm font-medium">التواريخ المتاحة</h3>
        <div className="grid grid-cols-2 gap-2">
          <Field label="من" htmlFor="filter-from">
            <Input
              id="filter-from"
              type="date"
              min={todayISO()}
              value={filters.from || ''}
              onChange={(event) => {
                const value = event.target.value;
                const nextTo = !value || !filters.to ? '' : filters.to < value ? value : filters.to;
                onChange({ from: value, to: nextTo });
              }}
            />
          </Field>
          <Field label="لحدود" htmlFor="filter-to">
            <Input
              id="filter-to"
              type="date"
              min={filters.from || todayISO()}
              value={filters.to || ''}
              disabled={!filters.from}
              onChange={(event) => onChange({ to: event.target.value })}
            />
          </Field>
        </div>
        <p className="mt-1.5 text-[11px] leading-4 text-muted">
          {filters.from
            ? 'غير الحوايج اللي متاحة في المدة كاملة.'
            : 'اختار نهار البداية، وبعدها حدّد وقتاش ترجّعها.'}
        </p>
      </div>

      <div>
        <h3 className="mb-2 text-sm font-medium">سعر النهار (د.ت)</h3>
        <div className="grid grid-cols-2 gap-2">
          <Input
            type="number"
            min="0"
            inputMode="numeric"
            value={filters.minPrice || ''}
            onChange={(event) => onChange({ minPrice: event.target.value })}
            placeholder="من"
            aria-label="أقل سعر في النهار"
            className="hide-number-spin"
          />
          <Input
            type="number"
            min="0"
            inputMode="numeric"
            value={filters.maxPrice || ''}
            onChange={(event) => onChange({ maxPrice: event.target.value })}
            placeholder="لحدود"
            aria-label="أعلى سعر في النهار"
            className="hide-number-spin"
          />
        </div>
        <p className="mt-1.5 text-[11px] leading-4 text-muted">
          الأسعار بالدينار التونسي، والدفع كاش وقت التسليم.
        </p>
      </div>

      <div className="h-px bg-line/80" />

      <Field label="ترتيب حسب" htmlFor="filter-sort">
        <Select
          id="filter-sort"
          value={filters.sort || 'newest'}
          onChange={(event) => onChange({ sort: event.target.value })}
        >
          {SORT_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </Select>
      </Field>
    </div>
  );
}
