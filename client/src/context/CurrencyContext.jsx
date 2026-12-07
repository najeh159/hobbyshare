import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { CURRENCIES } from '../lib/constants.js';
import { convertCurrency, formatCurrency } from '../lib/currency.js';
import { useAuth } from './AuthContext.jsx';

const CurrencyContext = createContext(null);
const STORAGE_KEY = 'hs_currency';

function readStoredCurrency() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored && CURRENCIES[stored]) return stored;
  } catch {
    // Ignore storage restrictions.
  }
  return 'EUR';
}

export function CurrencyProvider({ children }) {
  const { user } = useAuth();
  const [currency, setCurrencyState] = useState(readStoredCurrency);

  useEffect(() => {
    if (!user?.preferredCurrency) return;
    try {
      if (!localStorage.getItem(STORAGE_KEY) && CURRENCIES[user.preferredCurrency]) {
        setCurrencyState(user.preferredCurrency);
      }
    } catch {
      // Ignore storage restrictions.
    }
  }, [user?.id, user?.preferredCurrency]);

  const setCurrency = useCallback((code) => {
    if (!CURRENCIES[code]) return;
    setCurrencyState(code);
    try {
      localStorage.setItem(STORAGE_KEY, code);
    } catch {
      // Ignore storage restrictions.
    }
  }, []);

  const isConverted = useCallback((from) => from !== currency, [currency]);

  const format = useCallback(
    (amount, from = currency) =>
      formatCurrency(convertCurrency(amount, from, currency), currency),
    [currency]
  );

  const value = useMemo(
    () => ({ currency, setCurrency, isConverted, format, convert: convertCurrency, formatCurrency }),
    [currency, setCurrency, isConverted, format]
  );

  return <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>;
}

export function useCurrency() {
  const context = useContext(CurrencyContext);
  if (!context) throw new Error('useCurrency must be used inside CurrencyProvider');
  return context;
}
