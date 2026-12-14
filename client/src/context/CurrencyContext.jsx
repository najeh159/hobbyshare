import { createContext, useCallback, useContext, useMemo } from 'react';
import { formatCurrency } from '../lib/currency.js';

const CurrencyContext = createContext(null);

// HobbyShare Tunisia prices everything in dinars; the context stays so pages
// that ask for a formatter keep working without branching on currency.
const CURRENCY = 'TND';

export function CurrencyProvider({ children }) {
  const format = useCallback((amount) => formatCurrency(amount, CURRENCY), []);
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
