import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';
import { Select } from '../../components/common/Select';
import { LegalModal } from '../../components/common/LegalModal';
import {
  Wallet,
  Mail,
  Lock,
  User,
  ArrowLeft,
  Sparkles,
  KeyRound,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Eye,
  EyeOff,
  ShieldCheck,
} from 'lucide-react';

export type AuthMode = 'login' | 'register' | 'forgot-password' | 'reset-password';

export interface AuthPageProps {
  initialMode?: AuthMode;
  resetToken?: string;
  onResetTokenConsumed?: () => void;
  onBackToLanding: () => void;
}

export const AuthPage: React.FC<AuthPageProps> = ({
  initialMode = 'login',
  resetToken = '',
  onResetTokenConsumed,
  onBackToLanding,
}) => {
  const { login, register } = useAuth();
  const [mode, setMode] = useState<AuthMode>(initialMode);

  // Form fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [currency, setCurrency] = useState('₹');

  // Password visibility toggles
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Validation field-specific errors
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  // Reset password flow fields
  const [activeToken, setActiveToken] = useState(resetToken);
  const [newPassword, setNewPassword] = useState('');
  const [resetConfirmPassword, setResetConfirmPassword] = useState('');
  const [tokenVerifiedEmail, setTokenVerifiedEmail] = useState<string | null>(null);

  // Async states
  const [loading, setLoading] = useState(false);
  const [tokenVerifying, setTokenVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isDuplicateEmail, setIsDuplicateEmail] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [emailPreviewUrl, setEmailPreviewUrl] = useState<string | null>(null);
  const [devResetToken, setDevResetToken] = useState<string | null>(null);

  // Legal modal state
  const [legalModal, setLegalModal] = useState<'terms' | 'privacy' | null>(null);

  // Sync mode with prop changes or URL token
  useEffect(() => {
    if (resetToken) {
      setActiveToken(resetToken);
      setMode('reset-password');
    }
  }, [resetToken]);

  // When in reset-password mode, verify token validity
  useEffect(() => {
    if (mode === 'reset-password' && activeToken) {
      let isMounted = true;
      setTokenVerifying(true);
      setError(null);

      api.auth
        .verifyResetToken(activeToken)
        .then((res) => {
          if (isMounted) {
            setTokenVerifiedEmail(res.email);
            setTokenVerifying(false);
          }
        })
        .catch((err: any) => {
          if (isMounted) {
            setError(err.message || 'The password reset link is invalid or has expired.');
            setTokenVerifying(false);
          }
        });

      return () => {
        isMounted = false;
      };
    }
  }, [mode, activeToken]);

  const switchMode = (newMode: AuthMode) => {
    setMode(newMode);
    setError(null);
    setIsDuplicateEmail(false);
    setFieldErrors({});
    setSuccessMessage(null);
    setEmailPreviewUrl(null);
    setDevResetToken(null);
    setPassword('');
    setConfirmPassword('');
  };

  // Client-side validation helper
  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!email.trim()) {
      errors.email = 'Email address is required.';
    } else if (!emailRegex.test(email.trim())) {
      errors.email = 'Please enter a valid email address (e.g. name@example.com).';
    }

    if (mode === 'register') {
      if (!name.trim()) {
        errors.name = 'Full name is required.';
      } else if (name.trim().length < 2) {
        errors.name = 'Full name must be at least 2 characters.';
      }

      if (!password) {
        errors.password = 'Password is required.';
      } else if (password.length < 6) {
        errors.password = 'Password must be at least 6 characters.';
      }

      if (!confirmPassword) {
        errors.confirmPassword = 'Please confirm your password.';
      } else if (password !== confirmPassword) {
        errors.confirmPassword = 'Passwords do not match.';
      }
    } else if (mode === 'login') {
      if (!password) {
        errors.password = 'Password is required.';
      }
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleLoginOrRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsDuplicateEmail(false);

    if (!validateForm()) {
      return;
    }

    setLoading(true);

    try {
      if (mode === 'login') {
        await login({ email: email.trim(), password });
      } else {
        await register({
          name: name.trim(),
          email: email.trim(),
          password,
          currency,
        });
      }
    } catch (err: any) {
      const msg = err.message || 'Authentication failed. Please check your credentials.';
      setError(msg);
      if (msg.toLowerCase().includes('already exists') || msg.toLowerCase().includes('conflict')) {
        setIsDuplicateEmail(true);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);
    setEmailPreviewUrl(null);
    setDevResetToken(null);

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email.trim() || !emailRegex.test(email.trim())) {
      setError('Please enter a valid registered email address.');
      return;
    }

    setLoading(true);

    try {
      const res = await api.auth.forgotPassword(email.trim());
      setSuccessMessage(
        res.message || 'If an account exists with this email, password reset instructions have been sent.'
      );
      if (res.previewUrl) {
        setEmailPreviewUrl(res.previewUrl);
      }
      if (res.resetToken) {
        setDevResetToken(res.resetToken);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to send password reset email. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);

    if (newPassword.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    if (newPassword !== resetConfirmPassword) {
      setError('Passwords do not match. Please re-enter.');
      return;
    }

    if (!activeToken) {
      setError('Missing reset token. Please request a new password reset email.');
      return;
    }

    setLoading(true);

    try {
      const res = await api.auth.resetPassword({
        token: activeToken,
        newPassword,
      });

      setSuccessMessage(res.message || 'Password reset successfully! You can now log in.');
      if (onResetTokenConsumed) {
        onResetTokenConsumed();
      }
      if (res.email) {
        setEmail(res.email);
      }
      setPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      setError(err.message || 'Failed to reset password. The link may have expired.');
    } finally {
      setLoading(false);
    }
  };

  const autofillDemo = (type: 'user' | 'admin') => {
    if (type === 'user') {
      setEmail('demo@expensemate.com');
      setPassword('Demo@123');
      switchMode('login');
    } else {
      setEmail('admin@expensemate.com');
      setPassword('Admin@123');
      switchMode('login');
    }
    setError(null);
    setFieldErrors({});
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
        padding: '24px 16px',
        boxSizing: 'border-box',
        width: '100%',
        overflowX: 'hidden',
      }}
    >
      {/* Top Back Navigation */}
      <div style={{ width: '100%', maxWidth: '440px', marginBottom: '14px' }}>
        <button
          type="button"
          onClick={onBackToLanding}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            color: 'var(--text-muted)',
            fontSize: '13px',
            fontWeight: 500,
            cursor: 'pointer',
            background: 'none',
            border: 'none',
            padding: '6px 0',
            transition: 'color var(--transition-fast)',
          }}
          onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--text-main)')}
          onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-muted)')}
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
          padding: '30px 24px',
          backgroundColor: 'var(--bg-card-solid)',
          boxShadow: '0 20px 40px -15px rgba(0, 0, 0, 0.5)',
          borderRadius: 'var(--radius-lg, 16px)',
          border: '1px solid var(--border-subtle)',
          boxSizing: 'border-box',
        }}
      >
        {/* Header Icon & Title */}
        <div style={{ textAlign: 'center', marginBottom: '22px' }}>
          <div
            style={{
              width: '48px',
              height: '48px',
              borderRadius: 'var(--radius-md)',
              background:
                mode === 'forgot-password' || mode === 'reset-password'
                  ? 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)'
                  : 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ffffff',
              margin: '0 auto 12px auto',
              boxShadow:
                mode === 'forgot-password' || mode === 'reset-password'
                  ? '0 4px 14px rgba(59, 130, 246, 0.4)'
                  : '0 4px 14px rgba(16, 185, 129, 0.4)',
            }}
          >
            {mode === 'forgot-password' ? (
              <Mail size={22} />
            ) : mode === 'reset-password' ? (
              <KeyRound size={22} />
            ) : (
              <Wallet size={22} />
            )}
          </div>

          <h2 style={{ fontSize: '21px', fontWeight: 800, color: 'var(--text-main)', margin: '0 0 6px 0', letterSpacing: '-0.02em' }}>
            {mode === 'login' && 'Sign In to ExpenseMate'}
            {mode === 'register' && 'Create Your Account'}
            {mode === 'forgot-password' && 'Forgot Password'}
            {mode === 'reset-password' && 'Set New Password'}
          </h2>

          <p style={{ fontSize: '13px', color: 'var(--text-dim)', margin: 0, lineHeight: 1.5 }}>
            {mode === 'login' && 'Access your personal finance dashboard and records'}
            {mode === 'register' && 'Start your journey to organized budgeting and wealth tracking'}
            {mode === 'forgot-password' && 'Enter your email and we’ll send password recovery instructions'}
            {mode === 'reset-password' &&
              (tokenVerifiedEmail
                ? `Create a secure new password for ${tokenVerifiedEmail}`
                : 'Choose a strong, new password for your account')}
          </p>
        </div>

        {/* One-Click Demo Fast-login Card (On login and register) */}
        {(mode === 'login' || mode === 'register') && (
          <div
            style={{
              marginBottom: '20px',
              padding: '12px 14px',
              borderRadius: 'var(--radius-md)',
              backgroundColor: 'rgba(255, 255, 255, 0.03)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '11px',
                fontWeight: 700,
                color: 'var(--income-color)',
                letterSpacing: '0.05em',
                textTransform: 'uppercase',
                marginBottom: '8px',
              }}
            >
              <Sparkles size={13} />
              <span>One-Click Demo Logins • Synthetic Data</span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                icon={<User size={14} />}
                onClick={() => autofillDemo('user')}
                style={{ fontSize: '12.5px', height: '36px' }}
              >
                User Demo
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                icon={<ShieldCheck size={14} />}
                onClick={() => autofillDemo('admin')}
                style={{ fontSize: '12.5px', height: '36px' }}
              >
                Admin Demo
              </Button>
            </div>
          </div>
        )}

        {/* Error notification banner */}
        {error && (
          <div
            role="alert"
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '6px',
              padding: '12px 14px',
              borderRadius: 'var(--radius-sm, 8px)',
              backgroundColor: 'var(--expense-bg)',
              color: 'var(--expense-color)',
              fontSize: '13px',
              border: '1px solid var(--expense-border)',
              marginBottom: '18px',
              lineHeight: 1.45,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
              <AlertCircle size={16} style={{ flexShrink: 0, marginTop: '2px' }} />
              <div>{error}</div>
            </div>

            {/* Quick action if duplicate account */}
            {isDuplicateEmail && (
              <button
                type="button"
                onClick={() => switchMode('login')}
                style={{
                  alignSelf: 'flex-start',
                  marginTop: '4px',
                  color: 'var(--income-color)',
                  fontWeight: 600,
                  fontSize: '12px',
                  textDecoration: 'underline',
                  cursor: 'pointer',
                  background: 'none',
                  border: 'none',
                  padding: 0,
                }}
              >
                Click here to Sign In with this email →
              </button>
            )}
          </div>
        )}

        {/* Success message / Dev preview card */}
        {successMessage && (
          <div
            role="status"
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
              padding: '12px 14px',
              borderRadius: 'var(--radius-sm, 8px)',
              backgroundColor: 'rgba(16, 185, 129, 0.1)',
              color: 'var(--income-color)',
              fontSize: '13px',
              border: '1px solid rgba(16, 185, 129, 0.25)',
              marginBottom: '18px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
              <CheckCircle2 size={16} style={{ flexShrink: 0, marginTop: '1px' }} />
              <div style={{ fontWeight: 500 }}>{successMessage}</div>
            </div>

            {emailPreviewUrl && (
              <a
                href={emailPreviewUrl}
                target="_blank"
                rel="noreferrer"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  alignSelf: 'flex-start',
                  backgroundColor: 'rgba(16, 185, 129, 0.2)',
                  color: '#34d399',
                  padding: '6px 12px',
                  borderRadius: '6px',
                  fontSize: '12px',
                  fontWeight: 600,
                  textDecoration: 'none',
                  marginTop: '4px',
                }}
              >
                <span>View Sent Email (Dev Preview)</span>
                <ExternalLink size={13} />
              </a>
            )}

            {devResetToken && mode === 'forgot-password' && (
              <button
                type="button"
                onClick={() => {
                  setActiveToken(devResetToken);
                  switchMode('reset-password');
                }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  alignSelf: 'flex-start',
                  background: 'none',
                  border: 'none',
                  color: 'var(--text-main)',
                  textDecoration: 'underline',
                  fontSize: '12px',
                  cursor: 'pointer',
                  padding: 0,
                  marginTop: '2px',
                }}
              >
                Instant reset link (local test)
              </button>
            )}
          </div>
        )}

        {/* ============================================================ */}
        {/* VIEW 1 & 2: LOGIN / REGISTER FORM                            */}
        {/* ============================================================ */}
        {(mode === 'login' || mode === 'register') && (
          <form onSubmit={handleLoginOrRegister} noValidate style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {mode === 'register' && (
              <Input
                label="Full Name"
                type="text"
                placeholder="e.g. Rahul Sharma"
                leftIcon={<User size={16} />}
                value={name}
                error={fieldErrors.name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (fieldErrors.name) setFieldErrors((prev) => ({ ...prev, name: '' }));
                }}
                required
                autoComplete="name"
              />
            )}

            <Input
              label="Email Address"
              type="email"
              placeholder="name@example.com"
              leftIcon={<Mail size={16} />}
              value={email}
              error={fieldErrors.email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: '' }));
              }}
              required
              autoComplete="email"
            />

            <div>
              <Input
                label="Password"
                type={showPassword ? 'text' : 'password'}
                placeholder="••••••••"
                leftIcon={<Lock size={16} />}
                error={fieldErrors.password}
                helperText={mode === 'register' ? 'Must be at least 6 characters long' : undefined}
                rightIcon={
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    aria-pressed={showPassword}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: 'var(--text-dim)',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      padding: '4px',
                    }}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                }
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (fieldErrors.password) setFieldErrors((prev) => ({ ...prev, password: '' }));
                }}
                required
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              />

              {mode === 'login' && (
                <div style={{ textAlign: 'right', marginTop: '6px' }}>
                  <button
                    type="button"
                    onClick={() => switchMode('forgot-password')}
                    style={{
                      background: 'none',
                      border: 'none',
                      padding: 0,
                      color: 'var(--text-dim)',
                      fontSize: '12px',
                      cursor: 'pointer',
                      fontWeight: 500,
                      transition: 'color var(--transition-fast)',
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--income-color)')}
                    onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-dim)')}
                  >
                    Forgot password?
                  </button>
                </div>
              )}
            </div>

            {/* Confirm Password (Only on Signup) */}
            {mode === 'register' && (
              <Input
                label="Confirm Password"
                type={showConfirmPassword ? 'text' : 'password'}
                placeholder="Re-enter your password"
                leftIcon={<Lock size={16} />}
                error={fieldErrors.confirmPassword}
                rightIcon={
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                    aria-pressed={showConfirmPassword}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: 'var(--text-dim)',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      padding: '4px',
                    }}
                  >
                    {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                }
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  if (fieldErrors.confirmPassword) setFieldErrors((prev) => ({ ...prev, confirmPassword: '' }));
                }}
                required
                autoComplete="new-password"
              />
            )}

            {mode === 'register' && (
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
                  { value: 'A$', label: 'A$ (AUD - Australian Dollar)' },
                  { value: 'C$', label: 'C$ (CAD - Canadian Dollar)' },
                  { value: 'AED', label: 'AED (UAE Dirham)' },
                ]}
              />
            )}

            {/* Submit Button */}
            <Button
              type="submit"
              variant="primary"
              size="lg"
              loading={loading}
              disabled={loading}
              style={{
                width: '100%',
                marginTop: '6px',
                height: '46px',
                backgroundColor: 'var(--income-color)',
                color: '#ffffff',
                fontWeight: 700,
                boxShadow: '0 4px 14px rgba(16, 185, 129, 0.35)',
              }}
            >
              {mode === 'login' ? 'Sign In' : 'Create Free Account'}
            </Button>

            {/* Terms of Service & Privacy Policy Notice on Signup */}
            {mode === 'register' && (
              <p
                style={{
                  fontSize: '11.5px',
                  color: 'var(--text-dim)',
                  textAlign: 'center',
                  margin: '4px 0 0 0',
                  lineHeight: 1.5,
                }}
              >
                By creating an account, you agree to our{' '}
                <button
                  type="button"
                  onClick={() => setLegalModal('terms')}
                  style={{
                    color: 'var(--text-muted)',
                    textDecoration: 'underline',
                    cursor: 'pointer',
                    background: 'none',
                    border: 'none',
                    padding: 0,
                    fontSize: '11.5px',
                  }}
                >
                  Terms of Service
                </button>{' '}
                and{' '}
                <button
                  type="button"
                  onClick={() => setLegalModal('privacy')}
                  style={{
                    color: 'var(--text-muted)',
                    textDecoration: 'underline',
                    cursor: 'pointer',
                    background: 'none',
                    border: 'none',
                    padding: 0,
                    fontSize: '11.5px',
                  }}
                >
                  Privacy Policy
                </button>
                .
              </p>
            )}
          </form>
        )}

        {/* ============================================================ */}
        {/* VIEW 3: FORGOT PASSWORD FORM                                 */}
        {/* ============================================================ */}
        {mode === 'forgot-password' && (
          <form onSubmit={handleForgotPassword} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <Input
              label="Account Email Address"
              type="email"
              placeholder="Enter your registered email"
              leftIcon={<Mail size={16} />}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoFocus
              helperText="We will send a secure password reset link to this address."
            />

            <Button
              type="submit"
              variant="primary"
              size="lg"
              loading={loading}
              disabled={loading}
              style={{
                width: '100%',
                marginTop: '4px',
                height: '46px',
                backgroundColor: 'var(--income-color)',
                color: '#ffffff',
                fontWeight: 700,
              }}
            >
              Send Reset Link
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="md"
              onClick={() => switchMode('login')}
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', marginTop: '4px' }}
            >
              <ArrowLeft size={16} />
              <span>Back to Sign In</span>
            </Button>
          </form>
        )}

        {/* ============================================================ */}
        {/* VIEW 4: RESET NEW PASSWORD FORM                              */}
        {/* ============================================================ */}
        {mode === 'reset-password' && (
          <div>
            {tokenVerifying ? (
              <div style={{ textAlign: 'center', padding: '24px 0', color: 'var(--text-muted)' }}>
                <div
                  style={{
                    width: '32px',
                    height: '32px',
                    margin: '0 auto 12px auto',
                    borderRadius: '50%',
                    border: '3px solid var(--border-subtle)',
                    borderTopColor: '#3b82f6',
                    animation: 'spin 0.8s linear infinite',
                  }}
                />
                <span style={{ fontSize: '13px' }}>Verifying reset link...</span>
              </div>
            ) : successMessage ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', textAlign: 'center' }}>
                <p style={{ fontSize: '14px', color: 'var(--text-muted)', margin: '0' }}>
                  Your password has been updated. Please sign in with your new credentials.
                </p>
                <Button
                  type="button"
                  variant="primary"
                  size="lg"
                  onClick={() => switchMode('login')}
                  style={{ width: '100%', backgroundColor: 'var(--income-color)', color: '#ffffff' }}
                >
                  Proceed to Sign In
                </Button>
              </div>
            ) : (
              <form onSubmit={handleResetPassword} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <Input
                  label="New Password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Minimum 6 characters"
                  leftIcon={<Lock size={16} />}
                  rightIcon={
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: 'var(--text-dim)',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        padding: '4px',
                      }}
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  }
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                  autoFocus
                  helperText="Must contain at least 6 characters."
                />

                <Input
                  label="Confirm New Password"
                  type={showConfirmPassword ? 'text' : 'password'}
                  placeholder="Re-enter your new password"
                  leftIcon={<Lock size={16} />}
                  rightIcon={
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: 'var(--text-dim)',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        padding: '4px',
                      }}
                    >
                      {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  }
                  value={resetConfirmPassword}
                  onChange={(e) => setResetConfirmPassword(e.target.value)}
                  required
                />

                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  loading={loading}
                  disabled={loading}
                  style={{ width: '100%', marginTop: '6px', height: '46px', backgroundColor: 'var(--income-color)', color: '#ffffff' }}
                >
                  Update Password
                </Button>

                <Button
                  type="button"
                  variant="ghost"
                  size="md"
                  onClick={() => switchMode('login')}
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', marginTop: '4px' }}
                >
                  <ArrowLeft size={16} />
                  <span>Back to Sign In</span>
                </Button>
              </form>
            )}
          </div>
        )}

        {/* Mode Toggle Footer (Only for Login & Register) */}
        {(mode === 'login' || mode === 'register') && (
          <div style={{ marginTop: '20px', textAlign: 'center', fontSize: '13px', color: 'var(--text-muted)' }}>
            {mode === 'login' ? (
              <>
                Don't have an account?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('register')}
                  style={{
                    color: 'var(--income-color)',
                    fontWeight: 600,
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    padding: 0,
                  }}
                >
                  Sign up
                </button>
              </>
            ) : (
              <>
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  style={{
                    color: 'var(--income-color)',
                    fontWeight: 600,
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    padding: 0,
                  }}
                >
                  Sign in
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {/* Legal Modal */}
      {legalModal && (
        <LegalModal
          isOpen={true}
          type={legalModal}
          onClose={() => setLegalModal(null)}
        />
      )}
    </div>
  );
};

export default AuthPage;
