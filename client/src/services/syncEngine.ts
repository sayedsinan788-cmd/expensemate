/**
 * Sync engine — the piece that actually talks to the network on behalf of the
 * offline queue and the native detection queue. Kept separate from `offlineQueue`
 * (pure storage) and from `api` (interactive requests) so there is no import
 * cycle and each piece is testable on its own.
 */
import { apiUrl, isApiConfigured } from '../config/appConfig';
import { getToken } from './authToken';
import { offlineQueue, type QueuedMutation } from './offlineQueue';
import { clearAll } from './responseCache';
import { detectionBridge } from './detectionBridge';

export interface FlushResult {
  uploaded: number;
  remaining: number;
  conflicts: QueuedMutation[];
  permanentFailures: QueuedMutation[];
  /** True when we stopped early because the network was unreachable. */
  networkFailure: boolean;
}

export interface SyncSummary {
  queue: FlushResult;
  detections: { uploaded: number; remaining: number };
  syncedAt: number;
}

type ConflictListener = (conflicts: QueuedMutation[]) => void;
const conflictListeners = new Set<ConflictListener>();

export function onConflict(listener: ConflictListener): () => void {
  conflictListeners.add(listener);
  return () => conflictListeners.delete(listener);
}

function emitConflicts(conflicts: QueuedMutation[]): void {
  if (conflicts.length === 0) return;
  conflictListeners.forEach((l) => {
    try {
      l(conflicts);
    } catch {
      /* ignore */
    }
  });
}

function isOnline(): boolean {
  return typeof navigator === 'undefined' || navigator.onLine !== false;
}

/**
 * Replay queued mutations against the server, in order.
 *
 * Rules:
 *  - 2xx           → success, remove and drop related GET caches.
 *  - 409 conflict  → remove (the server already has a newer version) and report.
 *  - 404 on DELETE → success (already gone).
 *  - other 4xx     → permanent client error; remove and report (retrying loops).
 *  - 5xx / network → stop and keep the remainder for a later retry.
 */
export async function flushQueue(): Promise<FlushResult> {
  const result: FlushResult = {
    uploaded: 0,
    remaining: offlineQueue.size(),
    conflicts: [],
    permanentFailures: [],
    networkFailure: false,
  };

  if (!isApiConfigured()) {
    return result;
  }

  const queue = offlineQueue.all();
  const token = getToken();

  for (const mutation of queue) {
    let response: Response;
    try {
      response = await fetch(apiUrl(mutation.path), {
        method: mutation.method,
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: mutation.body !== undefined ? JSON.stringify(mutation.body) : undefined,
      });
    } catch {
      // Network dropped mid-flush: leave this and everything after it queued.
      result.networkFailure = true;
      break;
    }

    if (response.ok) {
      offlineQueue.remove(mutation.id);
      clearAll();
      result.uploaded++;
      continue;
    }

    if (response.status === 404 && mutation.method === 'DELETE') {
      // Already deleted elsewhere — treat as success.
      offlineQueue.remove(mutation.id);
      result.uploaded++;
      continue;
    }

    if (response.status >= 400 && response.status < 500) {
      offlineQueue.remove(mutation.id);
      if (response.status === 409) {
        result.conflicts.push(mutation);
      } else {
        result.permanentFailures.push(mutation);
      }
      continue;
    }

    // 5xx — server hiccup. Try again later.
    offlineQueue.markAttempt(mutation.id, `HTTP ${response.status}`);
    result.networkFailure = true;
    break;
  }

  result.remaining = offlineQueue.size();
  emitConflicts(result.conflicts);
  if (result.uploaded > 0 || result.remaining === 0) {
    offlineQueue.setLastSyncedAt(Date.now());
  }
  return result;
}

/** Flush pending writes AND drain any native detections the device captured. */
export async function syncAll(): Promise<SyncSummary> {
  let detections = { uploaded: 0, remaining: 0 };
  if (isOnline()) {
    try {
      detections = await detectionBridge.syncPending();
    } catch {
      /* detection drain is best-effort */
    }
  }

  const queue = await flushQueue();

  const syncedAt = Date.now();
  if (queue.remaining === 0) {
    offlineQueue.setLastSyncedAt(syncedAt);
  }

  // When online, clear stale cached GET queries so that active pages refetch
  // fresh data directly from the server database upon sync completion.
  if (isOnline() && !queue.networkFailure) {
    clearAll();
  }

  return { queue, detections, syncedAt };
}
