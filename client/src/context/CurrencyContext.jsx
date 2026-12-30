import { createContext, useCallback, useContext, useMemo } from 'react';
import { formatCurrency } from '../lib/currency.js';

const CurrencyContext = createContext(null);

// Listing prices use euros. The context remains for components sharing a formatter.
const CURRENCY = 'EUR';

export function CurrencyProvider({ children }) {
  const format = useCallback((amount, currency = CURRENCY) => formatCurrency(amount, currency), []);
  const isConverted = useCallback(() => false, []);
  const setCurrency = useCallback(() => {}, []);
  const convert = useCallback((amount) => Number(amount) || 0, []);

  const value = useMemo(
    () => ({ currency: CURRENCY, setCurrency, isConverted, format, convert, formatCurrency }),
    [format, isConverted, setCurrency, convert]
  );

  return <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>;
}

export function useCurrency() {
  const context = useContext(CurrencyContext);
  if (!context) throw new Error('useCurrency must be used inside CurrencyProvider');
  return context;
}
