// Generic, domain-agnostic client-side persistence seam. A `StorageBroker` is the sole surface the
// persistence hooks touch, so a component tree can swap `localStorage` for an in-memory map (tests) or a
// no-op (SSR) without any hook change. JSON is the wire format; every method is failure-tolerant — a quota,
// serialization, or parse error degrades to a miss, never a throw.

/** Defines a JSON key/value persistence seam the storage hooks read and write through. */
export interface StorageBroker {
  /** Reads and parses the value stored under `key`, or null when absent or unreadable. */
  read<T>(key: string): T | null;

  /** Serializes and writes `value`; reports false when storage or serialization is unavailable. */
  write<T>(key: string, value: T): boolean;

  /** Removes any value stored under `key`; reports false when storage is unavailable. */
  remove(key: string): boolean;

  /**
   * Calls `onChange` when another document changes `key` (written, removed or the whole store cleared); returns the
   * unsubscribe. Optional: a broker that cannot see outside writes omits it, and the hooks then sync nothing.
   */
  subscribe?(key: string, onChange: () => void): () => void;
}

/** Names a Web Storage area on `window`: `localStorage` outlives the tab, `sessionStorage` ends with it. */
type WebStorageArea = 'localStorage' | 'sessionStorage';

/** Resolves the ambient storage `area`, or null when unavailable — SSR, private mode, security exception. */
function resolveWebStorage(area: WebStorageArea): Storage | null {
  // `typeof window === 'undefined'` guards SSR; the try/catch guards a storage getter that throws
  // (Safari private mode, sandboxed iframes, blocked site data) rather than merely being absent.
  if (typeof window === 'undefined') return null;

  try {
    return window[area] ?? null;
  } catch {
    return null;
  }
}

/** Builds a JSON broker over one Web Storage area, resolved per call and never cached: a blocked store is a miss. */
function webStorageBroker(area: WebStorageArea, shared: boolean): StorageBroker {
  return {
    read<T>(key: string): T | null {
      const store = resolveWebStorage(area);
      if (store === null) return null;

      try {
        const raw = store.getItem(key);
        return raw === null ? null : (JSON.parse(raw) as T);
      } catch {
        return null;
      }
    },

    write<T>(key: string, value: T): boolean {
      const store = resolveWebStorage(area);
      if (store === null) return false;

      try {
        const serialized = JSON.stringify(value);
        if (serialized === undefined) return false;
        store.setItem(key, serialized);
        return true;
      } catch {
        return false;
      }
    },

    remove(key: string): boolean {
      const store = resolveWebStorage(area);
      if (store === null) return false;

      try {
        store.removeItem(key);
        return true;
      } catch {
        return false;
      }
    },

    // Only the area shared between tabs reports outside writes; a tab-scoped area has nobody else to hear from.
    ...(shared && {
      subscribe(key: string, onChange: () => void): () => void {
        if (typeof window === 'undefined') return () => undefined;

        // `key === null` is `clear()`; a different `storageArea` is the other Web Storage area.
        const listener = (event: StorageEvent): void => {
          if (event.storageArea !== null && event.storageArea !== resolveWebStorage(area)) return;
          if (event.key !== null && event.key !== key) return;
          onChange();
        };

        window.addEventListener('storage', listener);
        return () => window.removeEventListener('storage', listener);
      },
    }),
  };
}

/**
 * The production broker — persists through the browser's `localStorage` as JSON, SSR-safe and failure-tolerant.
 * A read that is absent, malformed, or blocked returns null; a write that exceeds quota or fails to serialize is
 * swallowed. Never throws, so a caller never has to guard the storage call. `subscribe` reports another tab's write
 * through the window `storage` event.
 */
export const localStorageStorageBroker: StorageBroker = webStorageBroker('localStorage', true);

/**
 * The tab-scoped broker — the {@link localStorageStorageBroker} contract over the browser's `sessionStorage`: the value
 * lives as long as the tab, survives its reloads, and is never shared with another tab, so nothing syncs across tabs.
 * SSR-safe and failure-tolerant the same way; never throws.
 */
export const sessionStorageStorageBroker: StorageBroker = webStorageBroker('sessionStorage', false);

/** Builds an isolated in-memory `StorageBroker` backed by a `Map` — the test double: no cross-tab sync, no DOM. */
export function memoryStorageBroker(): StorageBroker {
  const store = new Map<string, string>();

  return {
    read<T>(key: string): T | null {
      const raw = store.get(key);
      if (raw === undefined) return null;

      try {
        return JSON.parse(raw) as T;
      } catch {
        return null;
      }
    },

    write<T>(key: string, value: T): boolean {
      try {
        const serialized = JSON.stringify(value);
        if (serialized === undefined) return false;
        store.set(key, serialized);
        return true;
      } catch {
        return false;
      }
    },

    remove(key: string): boolean {
      store.delete(key);
      return true;
    },
  };
}
