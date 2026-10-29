import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';
import { Select } from '../../components/common/Select';
import { Badge } from '../../components/common/Badge';
import { User, Mail, Calendar, Shield, CheckCircle } from 'lucide-react';

export const ProfilePage: React.FC = () => {
  const { user, updateUser } = useAuth();

  const [name, setName] = useState(user?.name || '');
  const [currency, setCurrency] = useState(user?.currency || '₹');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(false);

    try {
      const updated = await api.auth.updateProfile({ name, currency });
      updateUser(updated);
      setSuccess(true);
    } catch (err: any) {
      setError(err.message || 'Failed to update profile.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', maxWidth: '800px' }}>
      <div>
        <h2 style={{ fontSize: '24px', fontWeight: 800, color: 'var(--text-main)' }}>Account Profile</h2>
        <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
          Manage your personal details and currency preferences.
        </p>
      </div>

      <Card>
        {/* User Card Header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '18px', marginBottom: '28px', paddingBottom: '20px', borderBottom: '1px solid var(--border-subtle)' }}>
          <div
            style={{
              width: '64px',
              height: '64px',
              borderRadius: '50%',
              backgroundColor: 'rgba(16, 185, 129, 0.15)',
              color: 'var(--income-color)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '26px',
              fontWeight: 800,
            }}
          >
            {user?.name ? user.name[0].toUpperCase() : 'U'}
          </div>

          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <h3 style={{ fontSize: '20px', fontWeight: 700, color: 'var(--text-main)' }}>{user?.name}</h3>
              <Badge variant={user?.role === 'admin' ? 'admin' : 'income'}>
                {user?.role}
              </Badge>
            </div>
            <div style={{ fontSize: '13px', color: 'var(--text-muted)', marginTop: '2px' }}>
              {user?.email}
            </div>
          </div>
        </div>

        {success && (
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
              marginBottom: '20px',
            }}
          >
            <CheckCircle size={16} />
            <span>Profile preferences updated successfully!</span>
          </div>
        )}

        {error && (
          <div
            style={{
              padding: '12px 14px',
              borderRadius: 'var(--radius-sm)',
              backgroundColor: 'var(--expense-bg)',
              color: 'var(--expense-color)',
              fontSize: '13px',
              border: '1px solid var(--expense-border)',
              marginBottom: '20px',
            }}
          >
            {error}
          </div>
        )}

        <form onSubmit={handleUpdate} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <Input
            label="Full Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            leftIcon={<User size={16} />}
            required
          />

          <Input
            label="Email Address"
            value={user?.email || ''}
            disabled
            leftIcon={<Mail size={16} />}
            helperText="Email cannot be changed directly."
          />

          <Select
            label="Currency Symbol"
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
            options={[
              { value: '₹', label: '₹ (INR - Indian Rupee)' },
              { value: '$', label: '$ (USD - US Dollar)' },
              { value: '€', label: '€ (EUR - Euro)' },
              { value: '£', label: '£ (GBP - British Pound)' },
              { value: '¥', label: '¥ (JPY - Japanese Yen)' },
            ]}
          />

          <Button
            type="submit"
            variant="primary"
            loading={loading}
            style={{ alignSelf: 'flex-start', marginTop: '10px' }}
          >
            Save Profile Changes
          </Button>
        </form>
      </Card>
    </div>
  );
};
