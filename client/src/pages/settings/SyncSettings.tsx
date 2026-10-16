import React, { useState } from 'react';
import { Wifi, WifiOff, RefreshCw, CloudUpload, Trash2, Server, CheckCircle, AlertTriangle } from 'lucide-react';
import { useSync } from '../../context/SyncContext';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';
import { offlineQueue } from '../../services/offlineQueue';
import { clearAll as clearResponseCache } from '../../services/responseCache';

function formatTime(ts: number | null): string {
  if (!ts) return 'Never';
  return new Date(ts).toLocaleString();
}

/**
 * Sync & Backend settings. On the phone this is where the user points the app
 * at their server (so no localhost is hard-coded in the APK); on the web these
 * controls are informational.
 */
export const SyncSettings: React.FC = () => {
  const {
    isOnline,
    pendingCount,
    lastSyncedAt,
    isSyncing,
    isNative,
    apiBase,
    apiConfigured,
    syncNow,
    setApiBase,
  } = useSync();

  const [url, setUrl] = useState(apiBase);
  const [saved, setSaved] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const handleSave = () => {
    setApiBase(url.trim() || null);
    setSaved(true);
    window.setTimeout(() => setSaved(false), 2500);
  };

  const handleClearQueue = () => {
    offlineQueue.clear();
    setConfirmClear(false);
  };

  return (
    <Card title="Sync & Backend" subtitle="Where this device stores and syncs your data">
      {isNative && !apiConfigured && (
        <div
          style={{
            padding: '12px 14px',
            borderRadius: 'var(--radius-sm)',
            backgroundColor: 'var(--expense-bg)',
            color: 'var(--expense-color)',
            border: '1px solid var(--expense-border)',
            fontSize: '13px',
            display: 'flex',
            gap: '8px',
            alignItems: 'center',
            marginBottom: '16px',
          }}
        >
          <AlertTriangle size={16} />
          <span>Enter your server URL below to connect this app to your account.</span>
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        <Input
          label="Backend server URL"
          placeholder="http://192.168.1.10:4000"
          leftIcon={<Server size={16} />}
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          helperText={
            isNative
              ? 'The computer/server running ExpenseMate. Example: http://192.168.1.10:4000'
              : 'Leave blank to use this site\u2019s own server. Only set this to point at another backend.'
          }
        />

        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <Button variant="primary" onClick={handleSave} icon={<Server size={16} />}>
            Save server URL
          </Button>
          {saved && (
            <span style={{ color: 'var(--income-color)', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <CheckCircle size={15} /> Saved
            </span>
          )}
        </div>

        {/* Status grid */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
            gap: '12px',
            marginTop: '6px',
          }}
        >
          <StatusTile
            icon={isOnline ? <Wifi size={16} /> : <WifiOff size={16} />}
            label="Connection"
            value={isOnline ? 'Online' : 'Offline'}
            tone={isOnline ? 'good' : 'warn'}
          />
          <StatusTile
            icon={<CloudUpload size={16} />}
            label="Pending changes"
            value={String(pendingCount)}
            tone={pendingCount > 0 ? 'warn' : 'good'}
          />
          <StatusTile
            icon={<RefreshCw size={16} />}
            label="Last synced"
            value={formatTime(lastSyncedAt)}
          />
        </div>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginTop: '4px' }}>
          <Button
            variant="secondary"
            icon={<RefreshCw size={16} style={isSyncing ? { animation: 'spin 0.8s linear infinite' } : undefined} />}
            loading={isSyncing}
            onClick={() => void syncNow()}
          >
            Sync now
          </Button>

          {!confirmClear ? (
            <Button
              variant="danger"
              icon={<Trash2 size={16} />}
              onClick={() => setConfirmClear(true)}
              disabled={pendingCount === 0}
            >
              Discard pending changes
            </Button>
          ) : (
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              <span style={{ fontSize: '13px', color: 'var(--expense-color)' }}>
                Discard {pendingCount} unsynced change(s)?
              </span>
              <Button variant="danger" onClick={handleClearQueue}>
                Yes, discard
              </Button>
              <Button variant="ghost" onClick={() => setConfirmClear(false)}>
                Cancel
              </Button>
            </div>
          )}
        </div>

        <button
          onClick={() => clearResponseCache()}
          style={{
            alignSelf: 'flex-start',
            background: 'none',
            border: 'none',
            color: 'var(--text-dim)',
            fontSize: '12px',
            textDecoration: 'underline',
            cursor: 'pointer',
            padding: 0,
          }}
        >
          Clear cached data
        </button>
      </div>
    </Card>
  );
};

const StatusTile: React.FC<{
  icon: React.ReactNode;
  label: string;
  value: string;
  tone?: 'good' | 'warn' | 'neutral';
}> = ({ icon, label, value, tone = 'neutral' }) => {
  const color =
    tone === 'good' ? 'var(--income-color)' : tone === 'warn' ? 'var(--warning-color, #b7791f)' : 'var(--text-main)';
  return (
    <div
      style={{
        padding: '12px',
        borderRadius: 'var(--radius-sm)',
        border: '1px solid var(--border-subtle)',
        backgroundColor: 'var(--bg-surface)',
        display: 'flex',
        flexDirection: 'column',
        gap: '4px',
      }}
    >
      <span style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: 'var(--text-dim)' }}>
        {icon} {label}
      </span>
      <span style={{ fontSize: '14px', fontWeight: 700, color }}>{value}</span>
    </div>
  );
};
