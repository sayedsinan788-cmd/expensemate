import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { offlineQueue, type QueuedMutation } from '../services/offlineQueue';
import { onConflict, syncAll } from '../services/syncEngine';
import { isApiConfigured, isNativePlatform, resolveApiBase, setStoredApiBase } from '../config/appConfig';
import { useAuth } from './AuthContext';

interface SyncContextType {
  isOnline: boolean;
  pendingCount: number;
  lastSyncedAt: number | null;
  isSyncing: boolean;
  /** Increments after a successful sync so pages can refetch/remount. */
  dataVersion: number;
  conflicts: QueuedMutation[];
  /** False on native when no backend URL has been configured yet. */
  apiConfigured: boolean;
  apiBase: string;
  isNative: boolean;
  syncNow: () => Promise<void>;
  /** Persist a new backend base URL and re-attempt a sync immediately. */
  setApiBase: (url: string | null) => void;
  clearConflicts: () => void;
}

const SyncContext = createContext<SyncContextType | undefined>(undefined);

const AUTO_SYNC_INTERVAL_MS = 45000;

export const SyncProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated } = useAuth();

  const [isOnline, setIsOnline] = useState<boolean>(
    () => typeof navigator === 'undefined' || navigator.onLine !== false
  );
  const [pendingCount, setPendingCount] = useState<number>(() => offlineQueue.size());
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(() => offlineQueue.getLastSyncedAt());
  const [isSyncing, setIsSyncing] = useState(false);
  const [dataVersion, setDataVersion] = useState(0);
  const [conflicts, setConflicts] = useState<QueuedMutation[]>([]);
  const [apiConfigured, setApiConfigured] = useState<boolean>(() => isApiConfigured());
  const [apiBase, setApiBaseState] = useState<string>(() => resolveApiBase());

  const syncingRef = useRef(false);

  const syncNow = useCallback(async () => {
    if (syncingRef.current || !isAuthenticated) return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
    if (!isApiConfigured()) return;

    syncingRef.current = true;
    setIsSyncing(true);
    try {
      const summary = await syncAll();
      setLastSyncedAt(offlineQueue.getLastSyncedAt());
      if (summary.queue.uploaded > 0 || summary.detections.uploaded > 0 || summary.queue.remaining === 0) {
        setDataVersion((v) => v + 1);
      }
      if (summary.queue.conflicts.length > 0) {
        setConflicts((prev) => [...prev, ...summary.queue.conflicts]);
      }
    } catch {
      /* sync failures are non-fatal; the queue persists for the next attempt */
    } finally {
      syncingRef.current = false;
      setIsSyncing(false);
    }
  }, [isAuthenticated]);

  // Keep the pending counter in sync with the persistent queue.
  useEffect(() => offlineQueue.subscribe((q) => setPendingCount(q.length)), []);

  // Surface server conflicts (409) so the UI can warn the user.
  useEffect(() => onConflict((list) => setConflicts((prev) => [...prev, ...list])), []);

  // React to connectivity changes.
  useEffect(() => {
    const goOnline = () => {
      setIsOnline(true);
      void syncNow();
    };
    const goOffline = () => setIsOnline(false);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, [syncNow]);

  // Initial sync + periodic retry while something is pending.
  useEffect(() => {
    if (!isAuthenticated) return;
    void syncNow();
    const id = window.setInterval(() => {
      if (offlineQueue.size() > 0) void syncNow();
    }, AUTO_SYNC_INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [isAuthenticated, syncNow]);

  // Opportunistically flush when the app regains focus and work is pending.
  useEffect(() => {
    const onFocus = () => {
      if (offlineQueue.size() > 0) void syncNow();
    };
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [syncNow]);

  // If a mutation is queued while we believed we were online (server down),
  // try again shortly after it appears.
  useEffect(() => {
    if (pendingCount === 0 || !isOnline || !isAuthenticated) return;
    const id = window.setTimeout(() => void syncNow(), 3000);
    return () => window.clearTimeout(id);
  }, [pendingCount, isOnline, isAuthenticated, syncNow]);

  const setApiBase = useCallback(
    (url: string | null) => {
      setStoredApiBase(url);
      setApiBaseState(resolveApiBase());
      setApiConfigured(isApiConfigured());
      void syncNow();
    },
    [syncNow]
  );

  const clearConflicts = useCallback(() => setConflicts([]), []);

  return (
    <SyncContext.Provider
      value={{
        isOnline,
        pendingCount,
        lastSyncedAt,
        isSyncing,
        dataVersion,
        conflicts,
        apiConfigured,
        apiBase,
        isNative: isNativePlatform(),
        syncNow,
        setApiBase,
        clearConflicts,
      }}
    >
      {children}
    </SyncContext.Provider>
  );
};

export const useSync = () => {
  const ctx = useContext(SyncContext);
  if (!ctx) throw new Error('useSync must be used within a SyncProvider');
  return ctx;
};
