import { useEffect, useState } from 'react';
import { SEARCH_DEBOUNCE_MS } from '../constants/domainConstants';

/**
 * PERF-05: Debounces high-frequency search input state before running table `.filter()` memos.
 */
export function useDebouncedValue<T>(value: T, delayMs: number = SEARCH_DEBOUNCE_MS): T {
  const [debounced, setDebounced] = useState<T>(value);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebounced(value);
    }, delayMs);
    return () => window.clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}
