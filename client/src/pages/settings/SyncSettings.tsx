import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Wifi,
  WifiOff,
  RefreshCw,
  CloudUpload,
  Trash2,
  Server,
  CheckCircle,
  AlertTriangle,
  Loader2,
  Info,
} from 'lucide-react';
import { useSync } from '../../context/SyncContext';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';
import { offlineQueue } from '../../services/offlineQueue';
import { clearAll as clearResponseCache } from '../../services/responseCache';
import { apiUrl, isApiConfigured, resolveApiBase, validateApiBaseUrl } from '../../config/appConfig';
import { getToken } from '../../services/authToken';

function formatTime(ts: number | null): string {
  if (!ts) return 'Never';
  try {
    return new Date(ts).toLocaleString();
  } catch {
    return 'Never';
  }
}

type ConnectionState = 'online' | 'offline' | 'connecting' | 'error' | 'unknown';

function getHealthUrl(base: string): string {
  // Prefer /health at API origin root when using absolute base; when relative, use /api/health
  if (!base) return '/api/health';
  if (base.endsWith('/api/v1')) {
    return `${base.replace(/\/api\/v1$/, '')}/health`;
  }
  return `${base}/health`;
}

function getApiHealthUrl(base: string): string {
  if (!base) return '/api/health';
  return apiUrl('/health');
}

export const SyncSettings: React.FC = () => {
  const {
    isOnline: navigatorOnline,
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
  const [urlError, setUrlError] = useState<string | null>(null);
  const [urlWarning, setUrlWarning] = useState<string | null>(null);
  const [connectionState, setConnectionState] = useState<ConnectionState>('unknown');
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [lastCheckedAt, setLastCheckedAt] = useState<number | null>(null);
  const checkingRef = useRef(false);

  // Keep input in sync if context changes
  useEffect(() => {
    setUrl(apiBase);
  }, [apiBase]);

  const checkConnection = useCallback(async () => {
    if (checkingRef.current) return;
    if (!navigator.onLine) {
      setConnectionState('offline');
      setConnectionError('Browser reports offline. Check your network connection.');
      setLastCheckedAt(Date.now());
      return;
    }
    if (!isApiConfigured()) {
      setConnectionState('error');
      setConnectionError('No backend configured. Set a server URL or use the default server.');
      setLastCheckedAt(Date.now());
      return;
    }

    checkingRef.current = true;
    setChecking(true);
    setConnectionState('connecting');
    setConnectionError(null);

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);

    try {
      const base = resolveApiBase();
      // Try API health first (with auth if present) to be more accurate
      const candidates = [getApiHealthUrl(base), getHealthUrl(base)];
      let ok = false;
      let lastErr: string | null = null;

      for (const candidate of candidates) {
        try {
          const token = getToken();
          const res = await fetch(candidate, {
            method: 'GET',
            headers: token ? { Authorization: `Bearer ${token}` } : undefined,
            signal: controller.signal,
            cache: 'no-store',
          });
          if (res.ok) {
            ok = true;
            break;
          }
          lastErr = `HTTP ${res.status}`;
        } catch (e: any) {
          if (e?.name === 'AbortError') {
            lastErr = 'Connection timed out (8s).';
          } else {
            lastErr = e?.message || 'Network request failed.';
          }
        }
      }

      if (ok) {
        setConnectionState('online');
        setConnectionError(null);
      } else {
        setConnectionState('error');
        setConnectionError(
          lastErr || 'Could not reach the backend. Verify the URL and that the server is running.'
        );
      }
    } finally {
      clearTimeout(timeout);
      checkingRef.current = false;
      setChecking(false);
      setLastCheckedAt(Date.now());
    }
  }, []);

  useEffect(() => {
    void checkConnection();
    const id = window.setInterval(() => void checkConnection(), 60000);
    const onOnline = () => void checkConnection();
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOnline);
    return () => {
      window.clearInterval(id);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOnline);
    };
  }, [checkConnection, apiBase, apiConfigured]);

  const handleSave = () => {
    setUrlError(null);
    setUrlWarning(null);
    setSaved(false);

    const result = validateApiBaseUrl(url);
    if (!result.valid) {
      setUrlError(result.error);
      return;
    }
    if (result.warning) {
      setUrlWarning(result.warning);
    }

    setApiBase(result.normalized === '' ? null : result.normalized);
    setSaved(true);
    window.setTimeout(() => setSaved(false), 2500);
    void checkConnection();
  };

  const handleSyncNow = async () => {
    if (checkingRef.current) return;
    await checkConnection();
    if (connectionState === 'offline') return;
    await syncNow();
    void checkConnection();
  };

  const handleClearQueue = () => {
    offlineQueue.clear();
    setConfirmClear(false);
    void checkConnection();
  };

  const connectionIcon =
    connectionState === 'online' ? (
      <Wifi size={16} />
    ) : connectionState === 'connecting' ? (
      <Loader2 size={16} className="spin" />
    ) : (
      <WifiOff size={16} />
    );

  const connectionTone: 'good' | 'warn' | 'neutral' =
    connectionState === 'online' ? 'good' : connectionState === 'error' || connectionState === 'offline' ? 'warn' : 'neutral';

  const connectionValue =
    connectionState === 'connecting'
      ? 'Connecting...'
      : connectionState === 'online'
      ? 'Online'
      : connectionState === 'offline'
      ? 'Offline'
      : connectionState === 'error'
      ? 'Connection Error'
      : 'Unknown';

  return (
    <Card title="Sync & Backend" subtitle="Configure where this device connects and how data syncs">
      {!apiConfigured && isNative && (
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
            alignItems: 'flex-start',
            marginBottom: '16px',
          }}
        >
          <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: '2px' }} />
          <span>Enter your server URL below to connect this app to your account.</span>
        </div>
      )}

      {isNative && (
        <div
          style={{
            padding: '10px 12px',
            borderRadius: 'var(--radius-sm)',
            backgroundColor: 'var(--ai-bg)',
            color: 'var(--text-main)',
            border: '1px solid var(--ai-border)',
            fontSize: '12px',
            display: 'flex',
            gap: '8px',
            alignItems: 'flex-start',
            marginBottom: '14px',
          }}
        >
          <Info size={14} style={{ flexShrink: 0, marginTop: '2px' }} />
          <span>
            Private IPs like <strong>192.168.1.10</strong> usually work only on the same Wi-Fi/LAN. For deployed
            apps, use your production backend URL.
          </span>
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        <Input
          label="Backend server URL"
          placeholder="http://192.168.1.10:4000"
          leftIcon={<Server size={16} />}
          value={url}
          onChange={(e) => {
            setUrl(e.target.value);
            setUrlError(null);
            setUrlWarning(null);
            setSaved(false);
          }}
          error={urlError || undefined}
          helperText={
            isNative
              ? 'Origin only (e.g. http://192.168.1.10:4000). Leave blank to use default on web.'
              : 'Leave blank to use this site\u2019s own server. Set an absolute URL only if pointing to a different backend.'
          }
        />

        {urlWarning && (
          <div
            style={{
              fontSize: '12px',
              color: 'var(--warning-color, #b7791f)',
              display: 'flex',
              gap: '6px',
              alignItems: 'flex-start',
              marginTop: '-6px',
            }}
          >
            <Info size={12} style={{ flexShrink: 0, marginTop: '2px' }} />
            <span>{urlWarning}</span>
          </div>
        )}

        <div className="sync-settings-actions">
          <Button variant="primary" onClick={handleSave} icon={<Server size={16} />}>
            Save server URL
          </Button>
          <Button
            variant="secondary"
            onClick={() => void checkConnection()}
            icon={<RefreshCw size={16} style={checking ? { animation: 'spin 0.8s linear infinite' } : undefined} />}
            disabled={checking}
          >
            Test connection
          </Button>
          {saved && (
            <span
              style={{
                color: 'var(--income-color)',
                fontSize: '13px',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              <CheckCircle size={15} /> Saved
            </span>
          )}
        </div>

        {/* Status grid */}
        <div className="sync-settings-grid" style={{ marginTop: '6px' }}>
          <StatusTile icon={connectionIcon} label="Connection" value={connectionValue} tone={connectionTone} />
          <StatusTile
            icon={<CloudUpload size={16} />}
            label="Pending changes"
            value={String(pendingCount)}
            tone={pendingCount > 0 ? 'warn' : 'good'}
          />
          <StatusTile icon={<RefreshCw size={16} />} label="Last synced" value={formatTime(lastSyncedAt)} />
        </div>

        {(connectionState === 'error' || connectionState === 'offline') && connectionError && (
          <div
            style={{
              padding: '10px 12px',
              borderRadius: 'var(--radius-sm)',
              backgroundColor: 'var(--expense-bg)',
              color: 'var(--expense-color)',
              border: '1px solid var(--expense-border)',
              fontSize: '12px',
              display: 'flex',
              gap: '8px',
              alignItems: 'flex-start',
            }}
          >
            <AlertTriangle size={14} style={{ flexShrink: 0, marginTop: '2px' }} />
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <span>{connectionError}</span>
              {lastCheckedAt && (
                <span style={{ color: 'var(--text-dim)' }}>Last checked: {new Date(lastCheckedAt).toLocaleTimeString()}</span>
              )}
            </div>
          </div>
        )}

        {connectionState === 'online' && lastCheckedAt && (
          <div style={{ fontSize: '11px', color: 'var(--text-dim)' }}>
            Last connection check: {new Date(lastCheckedAt).toLocaleTimeString()}
          </div>
        )}

        <div className="sync-settings-actions" style={{ marginTop: '4px' }}>
          <Button
            variant="secondary"
            icon={<RefreshCw size={16} style={isSyncing ? { animation: 'spin 0.8s linear infinite' } : undefined} />}
            loading={isSyncing}
            onClick={() => void handleSyncNow()}
            disabled={!isApiConfigured() || connectionState === 'offline'}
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
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '8px',
                alignItems: 'center',
                padding: '10px 12px',
                borderRadius: 'var(--radius-sm)',
                backgroundColor: 'var(--expense-bg)',
                border: '1px solid var(--expense-border)',
              }}
            >
              <span style={{ fontSize: '13px', color: 'var(--expense-color)' }}>
                Discard {pendingCount} unsynced change{pendingCount === 1 ? '' : 's'}? This cannot be undone.
              </span>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <Button variant="danger" onClick={handleClearQueue}>
                  Yes, discard
                </Button>
                <Button variant="ghost" onClick={() => setConfirmClear(false)}>
                  Cancel
                </Button>
              </div>
            </div>
          )}
        </div>

        <button
          onClick={() => {
            try {
              clearResponseCache();
            } catch {
              /* ignore */
            }
          }}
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
    tone === 'good'
      ? 'var(--income-color)'
      : tone === 'warn'
      ? 'var(--warning-color, #b7791f)'
      : 'var(--text-main)';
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
        minWidth: 0,
      }}
    >
      <span
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          fontSize: '12px',
          color: 'var(--text-dim)',
        }}
      >
        {icon} <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{label}</span>
      </span>
      <span
        style={{
          fontSize: '14px',
          fontWeight: 700,
          color,
          overflow: 'hidden',
          textOverflow: 'ellipsis',
        }}
      >
        {value}
      </span>
    </div>
  );
};
