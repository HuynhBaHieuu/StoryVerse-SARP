import { useCallback, useSyncExternalStore } from 'react';

/**
 * Small pieces of state kept in this browser only (favourites, appearance, read notifications…):
 * things the API has no place for yet. Every hook using the same key stays in sync.
 */
const listeners = new Map<string, Set<() => void>>();
const cache = new Map<string, { raw: string | null; value: unknown }>();

function read<T>(key: string, fallback: T): T {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(key);
  } catch {
    // storage unavailable
  }
  const hit = cache.get(key);
  if (hit && hit.raw === raw) return hit.value as T;
  let value = fallback;
  if (raw !== null) {
    try {
      value = JSON.parse(raw) as T;
    } catch {
      // corrupted entry: fall back
    }
  }
  cache.set(key, { raw, value });
  return value;
}

export function useLocal<T>(key: string, fallback: T) {
  const subscribe = useCallback(
    (fn: () => void) => {
      const set = listeners.get(key) ?? new Set();
      listeners.set(key, set);
      set.add(fn);
      return () => set.delete(fn);
    },
    [key],
  );
  const value = useSyncExternalStore(subscribe, () => read(key, fallback));
  const update = useCallback(
    (next: T | ((prev: T) => T)) => {
      const prev = read(key, fallback);
      const v = typeof next === 'function' ? (next as (p: T) => T)(prev) : next;
      try {
        localStorage.setItem(key, JSON.stringify(v));
      } catch {
        cache.set(key, { raw: null, value: v });
      }
      listeners.get(key)?.forEach((fn) => fn());
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key],
  );
  return [value, update] as const;
}

/** A set of ids kept locally, with a toggle. */
export function useLocalSet(key: string) {
  const [list, set] = useLocal<string[]>(key, []);
  const toggle = useCallback(
    (id: string) =>
      set((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id])),
    [set],
  );
  return { list, has: (id: string) => list.includes(id), toggle };
}
