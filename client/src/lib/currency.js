import { CURRENCIES } from './constants.js';

// Single-currency marketplace: rentals are priced and paid in Tunisian dinars.
export function convertCurrency(amount) {
  return Number.isFinite(Number(amount)) ? Number(amount) : 0;
}

export function formatCurrency(amount, currency = 'TND') {
  const value = Number(amount) || 0;
  const rounded = Math.round(value * 100) / 100;
  try {
    const number = new Intl.NumberFormat('fr-TN', {
      minimumFractionDigits: Number.isInteger(rounded) ? 0 : 2,
      maximumFractionDigits: 2,
    }).format(rounded);
    const symbol = CURRENCIES[currency]?.symbol || 'د.ت';
    return `${number} ${symbol}`;
  } catch {
    return `${rounded} د.ت`;
  }
}

export function formatListingPrice(amount, listingCurrency, displayCurrency = 'TND') {
  return {
    formatted: formatCurrency(amount, listingCurrency || displayCurrency),
    converted: false,
    value: Number(amount) || 0,
  };
}
