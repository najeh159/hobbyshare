import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapPin, Search } from 'lucide-react';
import { useCategories } from '../../context/CategoryContext.jsx';

export default function SearchBar({ compact = false, initialQuery = '', initialCategory = '', initialCity = '' }) {
  const navigate = useNavigate();
  const { categories } = useCategories();
  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState(initialCategory);
  const [city, setCity] = useState(initialCity);

  function handleSubmit(event) {
    event.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set('q', query.trim());
    if (category) params.set('category', category);
    if (city.trim()) params.set('city', city.trim());
    navigate(`/explore${params.toString() ? `?${params.toString()}` : ''}`);
  }

  if (compact) {
    return (
      <form
        onSubmit={handleSubmit}
        className="flex h-12 items-center gap-2 rounded-full border border-line bg-surface px-4 shadow-sm transition focus-within:border-ink/30 focus-within:ring-4 focus-within:ring-lime/25"
      >
        <Search size={17} className="shrink-0 text-muted" />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search gear…"
          className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted/60"
          aria-label="Search gear"
        />
        <button type="submit" className="text-xs font-semibold text-ink hover:underline">
          Search
        </button>
      </form>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-2 rounded-3xl border border-line bg-surface p-2.5 shadow-lift sm:flex-row sm:items-center sm:rounded-full"
    >
      <label className="flex min-w-0 flex-1 items-center gap-2.5 rounded-2xl px-4 py-2.5 transition hover:bg-bone/60 sm:py-1.5">
        <Search size={18} className="shrink-0 text-muted" />
        <span className="min-w-0 flex-1">
          <span className="block text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">
            What
          </span>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Camera, tent…"
            className="w-full bg-transparent text-sm font-medium outline-none placeholder:font-normal placeholder:text-muted/60"
            aria-label="Search gear"
          />
        </span>
      </label>

      <span className="hidden h-9 w-px bg-line sm:block" />

      <label className="min-w-0 rounded-2xl px-4 py-2.5 transition hover:bg-bone/60 sm:w-32 sm:py-1.5">
        <span className="block text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">
          Category
        </span>
        <select
          value={category}
          onChange={(event) => setCategory(event.target.value)}
          className="w-full cursor-pointer bg-transparent text-sm font-medium outline-none"
          aria-label="Category"
        >
          <option value="">All gear</option>
          {categories.map((item) => (
            <option key={item.value} value={item.value}>
              {item.value}
            </option>
          ))}
        </select>
      </label>

      <span className="hidden h-9 w-px bg-line sm:block" />

      <label className="flex min-w-0 items-center gap-2.5 rounded-2xl px-4 py-2.5 transition hover:bg-bone/60 sm:w-36 sm:py-1.5">
        <MapPin size={17} className="shrink-0 text-muted" />
        <span className="min-w-0 flex-1">
          <span className="block text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">
            Where
          </span>
          <input
            value={city}
            onChange={(event) => setCity(event.target.value)}
            placeholder="Any city"
            className="w-full bg-transparent text-sm font-medium outline-none placeholder:font-normal placeholder:text-muted/60"
            aria-label="City"
          />
        </span>
      </label>

      <button
        type="submit"
        className="btn btn-primary btn-md h-12 w-full shrink-0 px-5 sm:h-14 sm:w-14 sm:rounded-full sm:p-0"
        aria-label="Search"
      >
        <Search size={19} className="hidden sm:block" />
        <span className="sm:hidden">Search</span>
      </button>
    </form>
  );
}
