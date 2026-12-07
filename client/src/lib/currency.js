import { CURRENCIES } from './constants.js';

export function convertCurrency(amount, from = 'EUR', to = 'EUR') {
  if (!Number.isFinite(Number(amount))) return 0;
  const fromRate = CURRENCIES[from]?.rate ?? 1;
  const toRate = CURRENCIES[to]?.rate ?? 1;
  return (Number(amount) / fromRate) * toRate;
}

export function formatCurrency(amount, currency = 'EUR') {
  const value = Number(amount) || 0;
  try {
    return new Intl.NumberFormat('en-IE', {
      style: 'currency',
      currency,
      currencyDisplay: 'narrowSymbol',
      minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
      maximumFractionDigits: 2,
    }).format(value);
  } catch {
    return `${value.toFixed(2)} ${currency}`;
  }
}

export function formatListingPrice(amount, listingCurrency, displayCurrency) {
  const converted = listingCurrency !== displayCurrency;
  const value = converted
    ? convertCurrency(amount, listingCurrency, displayCurrency)
    : Number(amount) || 0;
  return {
    formatted: `${converted ? '≈ ' : ''}${formatCurrency(value, displayCurrency)}`,
    converted,
    value,
  };
}
