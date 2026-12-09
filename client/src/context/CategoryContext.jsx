import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../lib/api.js';
import { CATEGORIES as BASE_CATEGORIES } from '../lib/constants.js';

const CategoryContext = createContext(null);

const CUSTOM_META = { icon: 'sparkles', blurb: 'Suggested by the community' };

function mergeCategories(values) {
  const baseByValue = new Map(BASE_CATEGORIES.map((category) => [category.value.toLowerCase(), category]));
  const seen = new Set();
  const merged = [];

  values.forEach((value) => {
    const key = String(value).toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    merged.push(baseByValue.get(key) || { value, ...CUSTOM_META });
  });

  return merged.length ? merged : BASE_CATEGORIES;
}

export function CategoryProvider({ children }) {
  const [categories, setCategories] = useState(BASE_CATEGORIES);

  const refresh = useCallback(async () => {
    try {
      const data = await api.get('/categories');
      if (Array.isArray(data?.categories)) {
        setCategories(mergeCategories(data.categories));
      }
    } catch {
      // Keep the built-in list when the API is unreachable.
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const categoryValues = useMemo(() => categories.map((category) => category.value), [categories]);

  const value = useMemo(
    () => ({ categories, categoryValues, refresh }),
    [categories, categoryValues, refresh]
  );

  return <CategoryContext.Provider value={value}>{children}</CategoryContext.Provider>;
}

export function useCategories() {
  const context = useContext(CategoryContext);
  if (!context) throw new Error('useCategories must be used inside CategoryProvider');
  return context;
}
