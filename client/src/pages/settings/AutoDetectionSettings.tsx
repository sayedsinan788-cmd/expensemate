import React, { useEffect, useState } from 'react';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { detectionBridge, DetectionRuntimeStatus } from '../../services/detectionBridge';
import {
  Bell,
  BellOff,
  Smartphone,
  Lock,
  RefreshCw,
  CheckCircle,
  AlertCircle,
  Trash2,
} from 'lucide-react';

export const AutoDetectionSettings: React.FC = () => {
  const [status, setStatus] = useState<DetectionRuntimeStatus | null>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const supported = detectionBridge.isSupported();

  const refresh = async () => {
    const s = await detectionBridge.getStatus();
    setStatus(s);
  };

  useEffect(() => {
    refresh();
  }, []);

  const handleToggle = async () => {
    if (!status) return;
    setLoading(true);
    setError(null);
    setMessage(null);
    try {
      const next = !status.enabled;

      if (next && !status.permissionGranted) {
        const granted = await detectionBridge.requestPermission();
        if (!granted) {
          setError('Notification access was not granted. Detection stays off until permission is enabled in system settings.');
          await refresh();
          return;
        }
      }

      const updated = await detectionBridge.setEnabled(next);
      setStatus(updated);
      setMessage(next ? 'Automatic detection enabled.' : 'Automatic detection disabled.');
    } catch (err: any) {
      setError(err.message || 'Failed to update detection settings.');
    } finally {
      setLoading(false);
    }
  };

  const handleRequestPermission = async () => {
    setLoading(true);
    setError(null);
    try {
      const granted = await detectionBridge.requestPermission();
      if (!granted) {
        setError('Notification access is required for detection. Enable it for ExpenseMate in your device settings.');
      } else {
        setMessage('Notification access granted.');
      }
      await refresh();
    } finally {
      setLoading(false);
    }
  };

  const handleSync = async () => {
    setLoading(true);
    setError(null);
    setMessage(null);
    try {
      const { uploaded, remaining } = await detectionBridge.syncPending();
      setMessage(`Imported ${uploaded} detection(s); ${remaining} still queued on the device.`);
      await refresh();
    } catch (err: any) {
      setError(err.message || 'Sync failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleClear = async () => {
    setLoading(true);
    setError(null);
    setMessage(null);
    try {
      await detectionBridge.clearLocalData();
      setMessage('Local detection data cleared.');
      await refresh();
    } catch (err: any) {
      setError(err.message || 'Failed to clear local data.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card
      title="Automatic Expense Detection"
      subtitle="Turn payment notifications into expenses you can quickly review"
    >
      {/* Privacy explanation — always visible */}
      <div
        style={{
          display: 'flex',
          gap: '10px',
          padding: '12px 14px',
          borderRadius: 'var(--radius-sm)',
          backgroundColor: 'var(--bg-input)',
          border: '1px solid var(--border-subtle)',
          fontSize: '13px',
          color: 'var(--text-muted)',
          marginBottom: '18px',
        }}
      >
        <Lock size={16} style={{ flexShrink: 0, marginTop: '2px' }} />
        <span>
          Detection runs entirely on your device. Only structured details (amount, merchant, date) are
          extracted — the full notification text is <strong style={{ color: 'var(--text-main)' }}>never</strong> stored
          or sent anywhere. Nothing is added to your transactions until you confirm it.
        </span>
      </div>

      {!supported ? (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            padding: '16px',
            borderRadius: 'var(--radius-sm)',
            backgroundColor: 'var(--bg-card-hover)',
            border: '1px dashed var(--border-subtle)',
          }}
        >
          <Smartphone size={20} style={{ color: 'var(--text-dim)' }} />
          <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
            Automatic detection is available in the <strong style={{ color: 'var(--text-main)' }}>ExpenseMate Android app</strong>.
            Install the mobile app, grant notification access, and detected payments will appear under
            {' '}<strong style={{ color: 'var(--text-main)' }}>Detected Expenses</strong>.
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Enable toggle */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div
                style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: 'var(--radius-sm)',
                  backgroundColor: status?.enabled ? 'var(--income-bg)' : 'var(--bg-badge)',
                  color: status?.enabled ? 'var(--income-color)' : 'var(--text-dim)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {status?.enabled ? <Bell size={20} /> : <BellOff size={20} />}
              </div>
              <div>
                <div style={{ fontSize: '14px', fontWeight: 600 }}>Detection Status</div>
                <div style={{ fontSize: '13px', color: 'var(--text-dim)' }}>
                  {status?.enabled ? 'Active — watching payment notifications' : 'Turned off'}
                </div>
              </div>
            </div>

            <Button
              variant={status?.enabled ? 'secondary' : 'primary'}
              size="sm"
              onClick={handleToggle}
              loading={loading}
            >
              {status?.enabled ? 'Disable' : 'Enable Detection'}
            </Button>
          </div>

          {/* Permission + queue status */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '13px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid var(--border-subtle)' }}>
              <span style={{ color: 'var(--text-dim)' }}>Notification access</span>
              {status?.permissionGranted ? (
                <Badge variant="income" icon={<CheckCircle size={13} />}>Granted</Badge>
              ) : (
                <Badge variant="warning" icon={<AlertCircle size={13} />}>Not granted</Badge>
              )}
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid var(--border-subtle)' }}>
              <span style={{ color: 'var(--text-dim)' }}>Queued on device</span>
              <span style={{ fontWeight: 600 }}>{status?.queuedCount ?? 0}</span>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            {!status?.permissionGranted && (
              <Button variant="secondary" size="sm" icon={<Bell size={15} />} onClick={handleRequestPermission} loading={loading}>
                Grant Notification Access
              </Button>
            )}
            <Button variant="secondary" size="sm" icon={<RefreshCw size={15} />} onClick={handleSync} disabled={loading}>
              Sync Now
            </Button>
            <Button variant="ghost" size="sm" icon={<Trash2 size={15} />} onClick={handleClear} disabled={loading}>
              Clear Local Data
            </Button>
          </div>
        </div>
      )}

      {message && (
        <div
          style={{
            marginTop: '16px',
            padding: '10px 14px',
            borderRadius: 'var(--radius-sm)',
            backgroundColor: 'var(--income-bg)',
            color: 'var(--income-color)',
            fontSize: '13px',
            border: '1px solid var(--income-border)',
          }}
        >
          {message}
        </div>
      )}

      {error && (
        <div
          style={{
            marginTop: '16px',
            padding: '10px 14px',
            borderRadius: 'var(--radius-sm)',
            backgroundColor: 'var(--expense-bg)',
            color: 'var(--expense-color)',
            fontSize: '13px',
            border: '1px solid var(--expense-border)',
          }}
        >
          {error}
        </div>
      )}
    </Card>
  );
};
