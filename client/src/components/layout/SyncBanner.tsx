import React from 'react';
import { AlertTriangle, CloudOff, RefreshCw, ServerCrash, X } from 'lucide-react';
import { useSync } from '../../context/SyncContext';

export interface SyncBannerProps {
  onNavigate: (page: string) => void;
}

/**
 * Contextual status banner shown at the top of the content area. It only
 * appears when the user needs to know something: native app not pointed at a
 * server, offline, pending uploads, or a sync conflict.
 */
export const SyncBanner: React.FC<SyncBannerProps> = ({ onNavigate }) => {
  const {
    isOnline,
    pendingCount,
    isSyncing,
    conflicts,
    apiConfigured,
    isNative,
    syncNow,
    clearConflicts,
  } = useSync();

  const base: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '10px 14px',
    borderRadius: 'var(--radius-sm)',
    fontSize: '13px',
    marginBottom: '18px',
    border: '1px solid var(--border-subtle)',
  };

  const btn: React.CSSProperties = {
    marginLeft: 'auto',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    padding: '6px 12px',
    borderRadius: '999px',
    border: '1px solid currentColor',
    background: 'transparent',
    color: 'inherit',
    fontWeight: 700,
    fontSize: '12px',
    cursor: 'pointer',
  };

  // 1. Native app with no backend configured — the most important case.
  if (isNative && !apiConfigured) {
    return (
      <div style={{ ...base, backgroundColor: 'var(--expense-bg)', color: 'var(--expense-color)' }}>
        <ServerCrash size={18} />
        <span>
          No backend server configured. Set your server URL so this phone can sync with your account.
        </span>
        <button style={btn} onClick={() => onNavigate('settings')}>
          Configure
        </button>
      </div>
    );
  }

  // 2. Conflicts pushed back from the server (someone edited elsewhere).
  if (conflicts.length > 0) {
    return (
      <div style={{ ...base, backgroundColor: 'var(--warning-bg, rgba(208,135,0,0.12))', color: 'var(--warning-color, #b7791f)' }}>
        <AlertTriangle size={18} />
        <span>
          {conflicts.length} change{conflicts.length > 1 ? 's' : ''} couldn&apos;t be applied because the
          record changed on another device. Your latest data has been loaded.
        </span>
        <button style={btn} onClick={clearConflicts}>
          <X size={14} /> Dismiss
        </button>
      </div>
    );
  }

  // 3. Offline.
  if (!isOnline) {
    return (
      <div style={{ ...base, backgroundColor: 'var(--warning-bg, rgba(208,135,0,0.12))', color: 'var(--warning-color, #b7791f)' }}>
        <CloudOff size={18} />
        <span>
          You&apos;re offline. You can keep working — changes are saved and will sync automatically when
          you reconnect.
          {pendingCount > 0 ? ` (${pendingCount} pending)` : ''}
        </span>
      </div>
    );
  }

  // 4. Pending uploads while online.
  if (pendingCount > 0) {
    return (
      <div style={{ ...base, backgroundColor: 'var(--bg-surface)', color: 'var(--text-muted)' }}>
        <RefreshCw size={18} style={isSyncing ? { animation: 'spin 0.8s linear infinite' } : undefined} />
        <span>
          {isSyncing ? 'Syncing' : 'Waiting to sync'} {pendingCount} change{pendingCount > 1 ? 's' : ''}…
        </span>
        <button style={btn} onClick={() => void syncNow()}>
          Sync now
        </button>
      </div>
    );
  }

  return null;
};
