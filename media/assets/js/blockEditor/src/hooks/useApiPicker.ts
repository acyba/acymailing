import { useEffect, useRef } from 'react';

/**
 * Owns the lifecycle of debounce + AbortController refs for a search input;
 * the caller assigns timers / fresh controllers, cleanup clears and aborts them.
 */
export function useDebouncedAbortable() {
  const debounceRef = useRef<ReturnType<typeof setTimeout>>();
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      abortRef.current?.abort();
    };
  }, []);

  return { debounceRef, abortRef };
}
