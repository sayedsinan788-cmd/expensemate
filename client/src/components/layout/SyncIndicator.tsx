import React from 'react';
import { Cloud, CloudOff, RefreshCw } from 'lucide-react';
import { useSync } from '../../context/SyncContext';

/**
 * Small cloud status pill shown in the top bar. Reflects connectivity, pending
 * offline changes and in-flight syncing, and doubles as a manual "sync now".
 */
export const SyncIndicator: React.FC = () => {
  const { isOnline, pendingCount, isSyncing, syncNow, lastSyncedAt } = useSync();

  const label = !isOnline
    ? 'Offline'
    : isSyncing
      ? 'Syncing…'
      : pendingCount > 0
        ? `${pendingCount} pending`
        : 'Synced';

  const title = lastSyncedAt
    ? `Last synced ${new Date(lastSyncedAt).toLocaleTimeString()}`
    : 'Not synced yet';

  const color = !isOnline
    ? 'var(--expense-color)'
    : pendingCount > 0
      ? 'var(--warning-color, #d08700)'
      : 'var(--income-color)';

  const Icon = !isOnline ? CloudOff : isSyncing ? RefreshCw : Cloud;

  return (
    <button
      onClick={() => void syncNow()}
      title={title}
      aria-label={label}
      className="sync-indicator-btn"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '6px',
        padding: '6px 10px',
        borderRadius: '999px',
        border: '1px solid var(--border-subtle)',
        backgroundColor: 'var(--bg-card)',
        color,
        fontSize: '12px',
        fontWeight: 600,
        cursor: 'pointer',
        transition: 'all var(--transition-fast)',
        flexShrink: 0,
      }}
    >
      <Icon size={15} style={isSyncing ? { animation: 'spin 0.8s linear infinite' } : undefined} />
      <span className="sync-indicator-text hide-on-mobile">{label}</span>
    </button>
  );
};

