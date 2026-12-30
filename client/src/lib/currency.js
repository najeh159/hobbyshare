// Listing prices are denominated in EUR; TND formatting remains for old records.
export function convertCurrency(amount) {
  return Number.isFinite(Number(amount)) ? Number(amount) : 0;
}

export function formatCurrency(amount, currency = 'EUR') {
  const value = Number(amount) || 0;
  try {
    return new Intl.NumberFormat('en-IE', {
      style: 'currency',
      currency: currency === 'TND' ? 'TND' : 'EUR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(value);
  } catch {
    return `${value} ${currency === 'TND' ? 'TND' : 'EUR'}`;
  }
}

export function formatListingPrice(amount, listingCurrency, displayCurrency = 'EUR') {
  return {
    formatted: formatCurrency(amount, listingCurrency || displayCurrency),
    converted: false,
    value: Number(amount) || 0,
  };
}
