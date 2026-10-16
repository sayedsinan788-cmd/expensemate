/**
 * Durable queue of write requests made while offline (or that failed due to a
 * network drop). Mutations are replayed in order by the sync engine when
 * connectivity returns.
 *
 * It lives in localStorage so the queue survives app restarts (important on
 * Android where the process may be killed at any time).
 *
 * Coalescing: naive replay of every keystroke-level edit would be wasteful and
 * can fail (e.g. updating a row that only exists because of a not-yet-uploaded
 * create). We therefore fold queued operations for the same entity together:
 *   - create  + update  → single create with merged body
 *   - create  + delete  → dropped entirely (net nothing)
 *   - update  + update  → single update with merged body
 *   - update  + delete  → single delete
 */

export type QueuedMethod = 'POST' | 'PATCH' | 'PUT' | 'DELETE';

export interface QueuedMutation {
  id: string;
  method: QueuedMethod;
  /** API endpoint path, e.g. "/transactions/12". */
  path: string;
  /** Parsed JSON body to send (undefined for DELETE). */
  body?: Record<string, any>;
  /** Resource family, e.g. "transaction" — used for cache invalidation + UI. */
  entity: string;
  /** Human label for the pending-changes UI, e.g. "Edit transaction". */
  label: string;
  /** Optional coalescing key, e.g. "transaction:12". */
  coalesceKey?: string;
  createdAt: number;
  attempts: number;
  lastError?: string;
}

const QUEUE_KEY = 'expensemate_offline_queue';
const LAST_SYNC_KEY = 'expensemate_last_sync';

type Listener = (queue: QueuedMutation[]) => void;
const listeners = new Set<Listener>();
let memory: QueuedMutation[] | null = null;

function read(): QueuedMutation[] {
  if (memory) return memory;
  try {
    const raw = localStorage.getItem(QUEUE_KEY);
    memory = raw ? (JSON.parse(raw) as QueuedMutation[]) : [];
    if (!Array.isArray(memory)) memory = [];
  } catch {
    memory = [];
  }
  return memory;
}

function persist(): void {
  try {
    localStorage.setItem(QUEUE_KEY, JSON.stringify(memory ?? []));
  } catch {
    /* ignore */
  }
}

function emit(): void {
  const snapshot = [...read()];
  listeners.forEach((l) => {
    try {
      l(snapshot);
    } catch {
      /* listener errors must not break the queue */
    }
  });
}

function newId(): string {
  try {
    if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
      return crypto.randomUUID();
    }
  } catch {
    /* fall through */
  }
  return `m_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export const offlineQueue = {
  all(): QueuedMutation[] {
    return [...read()];
  },

  size(): number {
    return read().length;
  },

  subscribe(listener: Listener): () => void {
    listeners.add(listener);
    listener([...read()]);
    return () => listeners.delete(listener);
  },

  enqueue(input: Omit<QueuedMutation, 'id' | 'createdAt' | 'attempts'>): QueuedMutation {
    const list = read();
    const mutation: QueuedMutation = {
      ...input,
      id: newId(),
      createdAt: Date.now(),
      attempts: 0,
    };
    coalesce(list, mutation);
    persist();
    emit();
    return mutation;
  },

  remove(id: string): void {
    const list = read();
    const idx = list.findIndex((m) => m.id === id);
    if (idx !== -1) {
      list.splice(idx, 1);
      persist();
      emit();
    }
  },

  markAttempt(id: string, error?: string): void {
    const list = read();
    const m = list.find((x) => x.id === id);
    if (m) {
      m.attempts += 1;
      m.lastError = error;
      persist();
      emit();
    }
  },

  clear(): void {
    memory = [];
    persist();
    emit();
  },

  getLastSyncedAt(): number | null {
    try {
      const raw = localStorage.getItem(LAST_SYNC_KEY);
      return raw ? parseInt(raw, 10) : null;
    } catch {
      return null;
    }
  },

  setLastSyncedAt(ts: number): void {
    try {
      localStorage.setItem(LAST_SYNC_KEY, String(ts));
    } catch {
      /* ignore */
    }
  },
};

function coalesce(list: QueuedMutation[], incoming: QueuedMutation): void {
  const key = incoming.coalesceKey;
  if (!key) {
    list.push(incoming);
    return;
  }

  const idx = list.findIndex((m) => m.coalesceKey === key);
  if (idx === -1) {
    list.push(incoming);
    return;
  }

  const existing = list[idx];

  // A brand-new create for the same key shouldn't normally happen; keep both
  // to avoid data loss.
  if (incoming.method === 'POST') {
    list.push(incoming);
    return;
  }

  if (existing.method === 'POST') {
    if (incoming.method === 'DELETE') {
      // Created then deleted before syncing → nothing to do.
      list.splice(idx, 1);
      return;
    }
    // Fold the edit into the pending create.
    existing.body = { ...(existing.body || {}), ...(incoming.body || {}) };
    existing.label = incoming.label;
    return;
  }

  if (incoming.method === 'DELETE') {
    list[idx] = {
      ...existing,
      method: 'DELETE',
      body: undefined,
      label: incoming.label,
    };
    return;
  }

  // update onto update
  list[idx] = {
    ...existing,
    body: { ...(existing.body || {}), ...(incoming.body || {}) },
    label: incoming.label,
  };
}

/** Exponential backoff (capped) for retry scheduling. */
export function backoffDelayMs(attempts: number, base = 2000, max = 60000): number {
  return Math.min(max, base * Math.pow(2, Math.max(0, attempts)));
}
