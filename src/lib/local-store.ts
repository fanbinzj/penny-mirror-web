/**
 * Small values kept in localStorage and shared by every component that reads them, for the
 * reader's own choices (votes, watchlist) until sign-in lets the backend keep them.
 */
export interface LocalStore<T> {
  read(): T;
  write(value: T): void;
  subscribe(onChange: () => void): () => void;
  /** What the server renders, and what a reader without saved data sees. */
  fallback: T;
}

export function createLocalStore<T>(key: string, fallback: T): LocalStore<T> {
  const listeners = new Set<() => void>();
  // useSyncExternalStore needs the same object back while the stored text is unchanged.
  let cached: { raw: string | null; value: T } | null = null;

  function read(): T {
    let raw: string | null = null;
    try {
      raw = window.localStorage.getItem(key);
    } catch {
      // Storage can be unavailable (private browsing, blocked cookies): fall back to the default.
    }
    if (cached && cached.raw === raw) return cached.value;
    let value = fallback;
    if (raw) {
      try {
        value = JSON.parse(raw) as T;
      } catch {
        value = fallback;
      }
    }
    cached = { raw, value };
    return value;
  }

  function write(value: T) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Keep the choice for this page view at least.
      cached = { raw: JSON.stringify(value), value };
    }
    listeners.forEach((listener) => listener());
  }

  function subscribe(onChange: () => void) {
    listeners.add(onChange);
    const onStorage = (event: StorageEvent) => {
      if (event.key === key) onChange();
    };
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(onChange);
      window.removeEventListener("storage", onStorage);
    };
  }

  return { read, write, subscribe, fallback };
}
