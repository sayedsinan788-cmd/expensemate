/**
 * Tiny read-through cache for GET responses, backed by localStorage.
 *
 * Purpose: when the device is offline, pages can still render the last-known
 * server state instead of a blank screen. It is deliberately simple — keyed by
 * request, stores the parsed `data`, stamped with a time. It is NOT a source of
 * truth: fresh server responses always overwrite it, and any 2xx write clears
 * the related keys via `invalidate`.
 */

interface CacheEntry<T = any> {
  data: T;
  savedAt: number;
}

const PREFIX = 'expensemate_cache:';

export function cacheKey(method: string, endpoint: string): string {
  return `${method.toUpperCase()} ${endpoint}`;
}

export function cacheSet(key: string, data: any): void {
  try {
    const entry: CacheEntry = { data, savedAt: Date.now() };
    localStorage.setItem(PREFIX + key, JSON.stringify(entry));
  } catch {
    /* quota/private mode — caching is best-effort */
  }
}

export function cacheGet<T = any>(key: string): { data: T; savedAt: number } | null {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    if (!raw) return null;
    const entry = JSON.parse(raw) as CacheEntry<T>;
    if (!entry || typeof entry !== 'object' || !('data' in entry)) return null;
    return { data: entry.data, savedAt: entry.savedAt };
  } catch {
    return null;
  }
}

/** Remove every cached GET belonging to a resource prefix (e.g. '/transactions'). */
export function invalidate(prefix: string): void {
  try {
    const keys: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(PREFIX)) keys.push(k);
    }
    for (const full of keys) {
      const key = full.slice(PREFIX.length);
      // key looks like "GET /transactions?..."
      if (key.includes(prefix)) localStorage.removeItem(full);
    }
  } catch {
    /* ignore */
  }
}

export function clearAll(): void {
  try {
    const keys: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(PREFIX)) keys.push(k);
    }
    keys.forEach((k) => localStorage.removeItem(k));
  } catch {
    /* ignore */
  }
}

export interface CachedSnapshot {
  key: string;
  savedAt: number;
}

export function listCache(): CachedSnapshot[] {
  const out: CachedSnapshot[] = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const full = localStorage.key(i);
      if (!full || !full.startsWith(PREFIX)) continue;
      try {
        const entry = JSON.parse(localStorage.getItem(full) || '') as CacheEntry;
        out.push({ key: full.slice(PREFIX.length), savedAt: entry.savedAt });
      } catch {
        /* skip corrupt entry */
      }
    }
  } catch {
    /* ignore */
  }
  return out;
}
