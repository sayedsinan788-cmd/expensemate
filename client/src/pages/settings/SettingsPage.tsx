import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { api } from '../../services/api';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';
import { Moon, Sun, Lock, Shield, CheckCircle, Info } from 'lucide-react';
import { AutoDetectionSettings } from './AutoDetectionSettings';
import { SyncSettings } from './SyncSettings';

export const SettingsPage: React.FC = () => {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordSuccess, setPasswordSuccess] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    setPasswordSuccess(false);

    if (newPassword.length < 6) {
      setPasswordError('New password must be at least 6 characters long.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError('New passwords do not match.');
      return;
    }

    setPasswordLoading(true);
    try {
      await api.auth.updatePassword({ currentPassword, newPassword });
      setPasswordSuccess(true);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      setPasswordError(err.message || 'Failed to update password.');
    } finally {
      setPasswordLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', maxWidth: '800px' }}>
      <div>
        <h2 style={{ fontSize: '24px', fontWeight: 800, color: 'var(--text-main)' }}>Settings</h2>
        <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
          Manage your app interface preferences and account security.
        </p>
      </div>

      {/* Theme Preferences */}
      <Card title="Interface & Appearance" subtitle="Customize the visual theme of ExpenseMate">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 0' }}>
          <div>
            <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-main)' }}>Theme Mode</div>
            <div style={{ fontSize: '13px', color: 'var(--text-dim)' }}>
              Current theme is {theme === 'dark' ? 'Dark (Night)' : 'Light (Day)'}
            </div>
          </div>

          <Button
            variant="secondary"
            icon={theme === 'dark' ? <Moon size={16} /> : <Sun size={16} />}
            onClick={toggleTheme}
          >
            {theme === 'dark' ? 'Switch to Light' : 'Switch to Dark'}
          </Button>
        </div>
      </Card>

      {/* Automatic Expense Detection */}
      <AutoDetectionSettings />

      {/* Sync & Backend */}
      <SyncSettings />

      {/* Security: Change Password */}
      <Card title="Security & Credentials" subtitle="Update your account login password">
        {passwordSuccess && (
          <div
            style={{
              padding: '12px 14px',
              borderRadius: 'var(--radius-sm)',
              backgroundColor: 'var(--income-bg)',
              color: 'var(--income-color)',
              fontSize: '13px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              border: '1px solid var(--income-border)',
              marginBottom: '16px',
            }}
          >
            <CheckCircle size={16} />
            <span>Password updated successfully!</span>
          </div>
        )}

        {passwordError && (
          <div
            style={{
              padding: '12px 14px',
              borderRadius: 'var(--radius-sm)',
              backgroundColor: 'var(--expense-bg)',
              color: 'var(--expense-color)',
              fontSize: '13px',
              border: '1px solid var(--expense-border)',
              marginBottom: '16px',
            }}
          >
            {passwordError}
          </div>
        )}

        <form onSubmit={handlePasswordSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <Input
            label="Current Password"
            type="password"
            placeholder="••••••••"
            leftIcon={<Lock size={16} />}
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            required
          />

          <Input
            label="New Password"
            type="password"
            placeholder="••••••••"
            leftIcon={<Lock size={16} />}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            required
            helperText="Minimum 6 characters"
          />

          <Input
            label="Confirm New Password"
            type="password"
            placeholder="••••••••"
            leftIcon={<Lock size={16} />}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
          />

          <Button
            type="submit"
            variant="primary"
            loading={passwordLoading}
            style={{ alignSelf: 'flex-start', marginTop: '8px' }}
          >
            Update Password
          </Button>
        </form>
      </Card>

      {/* System Information */}
      <Card title="System Diagnostics" subtitle="Application status and architectural details">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '13px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--border-subtle)' }}>
            <span style={{ color: 'var(--text-dim)' }}>Architecture</span>
            <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>Relational SQLite / Node.js Express</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--border-subtle)' }}>
            <span style={{ color: 'var(--text-dim)' }}>AI Integration</span>
            <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>Isolated Provider Adapter (Google Gemini / OpenAI)</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0' }}>
            <span style={{ color: 'var(--text-dim)' }}>Client Build</span>
            <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>React 18 + TypeScript + Vite</span>
          </div>
        </div>
      </Card>
    </div>
  );
};
