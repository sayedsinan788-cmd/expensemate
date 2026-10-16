import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';
import { Select } from '../../components/common/Select';
import { Wallet, Mail, Lock, User, ArrowLeft, Sparkles } from 'lucide-react';

export interface AuthPageProps {
  initialMode?: 'login' | 'register';
  onBackToLanding: () => void;
}

export const AuthPage: React.FC<AuthPageProps> = ({
  initialMode = 'login',
  onBackToLanding,
}) => {
  const { login, register } = useAuth();
  const [isLogin, setIsLogin] = useState(initialMode === 'login');

  // Form states
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [currency, setCurrency] = useState('₹');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (isLogin) {
        await login({ email, password });
      } else {
        await register({ name, email, password, currency });
      }
    } catch (err: any) {
      setError(err.message || 'Authentication failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const autofillDemo = (type: 'user' | 'admin') => {
    if (type === 'user') {
      setEmail('demo@expensemate.com');
      setPassword('Demo@123');
      setIsLogin(true);
    } else {
      setEmail('admin@expensemate.com');
      setPassword('Admin@123');
      setIsLogin(true);
    }
    setError(null);
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        backgroundColor: 'var(--bg-app)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px',
      }}
    >
      {/* Back button */}
      <div style={{ width: '100%', maxWidth: '440px', marginBottom: '16px' }}>
        <button
          onClick={onBackToLanding}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            color: 'var(--text-muted)',
            fontSize: '13px',
            fontWeight: 500,
          }}
        >
          <ArrowLeft size={16} />
          <span>Back to Home</span>
        </button>
      </div>

      <div
        className="glass-panel animate-fade-in"
        style={{
          width: '100%',
          maxWidth: '440px',
          padding: '36px',
          backgroundColor: 'var(--bg-card-solid)',
        }}
      >
        {/* Header Branding */}
        <div style={{ textAlign: 'center', marginBottom: '28px' }}>
          <div
            style={{
              width: '48px',
              height: '48px',
              borderRadius: 'var(--radius-md)',
              background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ffffff',
              margin: '0 auto 14px auto',
              boxShadow: '0 4px 14px rgba(16, 185, 129, 0.4)',
            }}
          >
            <Wallet size={24} />
          </div>
          <h2 style={{ fontSize: '22px', fontWeight: 800, color: 'var(--text-main)' }}>
            {isLogin ? 'Sign in to ExpenseMate' : 'Create an Account'}
          </h2>
          <p style={{ fontSize: '13px', color: 'var(--text-dim)', marginTop: '4px' }}>
            {isLogin
              ? 'Access your personal finance dashboard and records'
              : 'Start your journey to organized budgeting and wealth tracking'}
          </p>
        </div>

        {/* Demo Fast-login Buttons */}
        <div style={{ marginBottom: '22px', padding: '12px', borderRadius: 'var(--radius-md)', backgroundColor: 'var(--bg-app)', border: '1px solid var(--border-subtle)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', fontWeight: 600, color: 'var(--income-color)', textTransform: 'uppercase', marginBottom: '8px' }}>
            <Sparkles size={13} />
            <span>One-Click Demo Logins</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => autofillDemo('user')}
            >
              User Demo
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => autofillDemo('admin')}
            >
              Admin Demo
            </Button>
          </div>
        </div>

        {/* Error notice */}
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

        {/* Form */}
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {!isLogin && (
            <Input
              label="Full Name"
              type="text"
              placeholder="e.g. Rahul Sharma"
              leftIcon={<User size={16} />}
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          )}

          <Input
            label="Email Address"
            type="email"
            placeholder="name@example.com"
            leftIcon={<Mail size={16} />}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
          />

          <Input
            label="Password"
            type="password"
            placeholder="••••••••"
            leftIcon={<Lock size={16} />}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete={isLogin ? 'current-password' : 'new-password'}
          />

          {!isLogin && (
            <Select
              label="Preferred Currency Symbol"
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
          )}

          <Button
            type="submit"
            variant="primary"
            size="lg"
            loading={loading}
            style={{ marginTop: '8px' }}
          >
            {isLogin ? 'Sign In' : 'Create Free Account'}
          </Button>
        </form>

        {/* Mode Toggle Footer */}
        <div style={{ marginTop: '24px', textAlign: 'center', fontSize: '13px', color: 'var(--text-muted)' }}>
          {isLogin ? (
            <>
              Don't have an account?{' '}
              <button
                type="button"
                onClick={() => {
                  setIsLogin(false);
                  setError(null);
                }}
                style={{ color: 'var(--income-color)', fontWeight: 600 }}
              >
                Sign up
              </button>
            </>
          ) : (
            <>
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => {
                  setIsLogin(true);
                  setError(null);
                }}
                style={{ color: 'var(--income-color)', fontWeight: 600 }}
              >
                Sign in
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
