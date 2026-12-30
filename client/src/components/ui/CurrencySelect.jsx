import { useCurrency } from '../../context/CurrencyContext.jsx';
import { CURRENCIES } from '../../lib/constants.js';

export default function CurrencySelect({ className = '' }) {
  const { currency, setCurrency } = useCurrency();
  return (
    <label className={`relative inline-flex items-center ${className}`}>
      <span className="sr-only">Display Currency</span>
      <select
        value={currency}
        onChange={(event) => setCurrency(event.target.value)}
        className="h-9 cursor-pointer appearance-none rounded-full border border-line bg-white/70 ps-3 pe-8 text-xs font-semibold text-ink transition hover:border-ink/20 focus:outline-none focus:ring-4 focus:ring-lime/30"
      >
        {Object.values(CURRENCIES).map((item) => (
          <option key={item.code} value={item.code}>
            {item.code} {item.symbol}
          </option>
        ))}
      </select>
      <span className="pointer-events-none absolute end-3 text-[9px] text-muted">▼</span>
    </label>
  );
}
