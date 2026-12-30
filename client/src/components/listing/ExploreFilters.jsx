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
          <h3 className="text-sm font-semibold">Type</h3>
          {activeCount > 0 && (
            <button
              type="button"
              onClick={onClear}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-muted transition hover:text-ink"
            >
              <RotateCcw size={11} /> Reset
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
            All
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

      <Field label="City" htmlFor="filter-city">
        <Input
          id="filter-city"
          value={filters.city || ''}
          onChange={(event) => onChange({ city: event.target.value })}
          placeholder="Gabes, Medenine, Tunis…"
        />
      </Field>

      <div>
        <h3 className="mb-2 text-sm font-medium">Available Dates</h3>
        <div className="grid grid-cols-2 gap-2">
          <Field label="From" htmlFor="filter-from">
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
          <Field label="To" htmlFor="filter-to">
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
            ? 'Excludes items not available for the entire duration.'
            : 'Select a start date, then specify the return date.'}
        </p>
      </div>

      <div>
        <h3 className="mb-2 text-sm font-medium">Price per Day (EUR)</h3>
        <div className="grid grid-cols-2 gap-2">
          <Input
            type="number"
            min="0"
            inputMode="numeric"
            value={filters.minPrice || ''}
            onChange={(event) => onChange({ minPrice: event.target.value })}
            placeholder="Min"
            aria-label="Minimum price per day"
            className="hide-number-spin"
          />
          <Input
            type="number"
            min="0"
            inputMode="numeric"
            value={filters.maxPrice || ''}
            onChange={(event) => onChange({ maxPrice: event.target.value })}
            placeholder="Max"
            aria-label="Maximum price per day"
            className="hide-number-spin"
          />
        </div>
        <p className="mt-1.5 text-[11px] leading-4 text-muted">
          Prices are listed in euros. Members arrange payment directly.
        </p>
      </div>

      <div className="h-px bg-line/80" />

      <Field label="Sort By" htmlFor="filter-sort">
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
