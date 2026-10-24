import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import { LegalModal } from '../../components/common/LegalModal';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
  User,
} from 'lucide-react';

export type AuthMode = 'login' | 'register' | 'forgot-password' | 'reset-password';
type AccountType = 'user' | 'admin';

export interface AuthPageProps {
  initialMode?: AuthMode;
  resetToken?: string;
  onResetTokenConsumed?: () => void;
  onBackToLanding: () => void;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function passwordPolicyError(value: string): string | null {
  if (value.length < 8) return 'Password must be at least 8 characters.';
  if (!/[A-Za-z]/.test(value) || !/\d/.test(value)) {
    return 'Password must include at least one letter and one number.';
  }
  return null;
}

/* ── Shared brand header used across all auth views ─────────────────── */
const AuthBrandHeader: React.FC<{ onBack: () => void }> = ({ onBack }) => (
  <div className="auth2-brand-bar">
    <button type="button" className="auth2-back-btn" onClick={onBack} aria-label="Go back to home">
      <ArrowLeft size={18} />
    </button>
    <div className="auth2-brand" role="img" aria-label="ExpenseMate logo">
      <div className="auth2-brand-icon" aria-hidden="true">
        <svg width="26" height="26" viewBox="0 0 40 40" fill="none">
          <rect width="40" height="40" rx="10" fill="#10b981" />
          <rect x="7" y="14" width="6" height="3" rx="1.5" fill="white" />
          <rect x="7" y="20" width="6" height="3" rx="1.5" fill="white" />
          <rect x="7" y="26" width="6" height="3" rx="1.5" fill="white" />
          <rect x="17" y="10" width="16" height="3" rx="1.5" fill="white" opacity="0.7" />
          <rect x="17" y="17" width="12" height="3" rx="1.5" fill="white" />
          <rect x="17" y="24" width="14" height="3" rx="1.5" fill="white" opacity="0.7" />
        </svg>
      </div>
      <div className="auth2-brand-text">
        <span className="auth2-brand-name">Expense<span className="auth2-brand-accent">Mate</span></span>
        <span className="auth2-brand-tagline">TRACK · PLAN · SAVE · GROW</span>
      </div>
    </div>
  </div>
);

/* ── Styled input with left icon and optional right slot ─────────────── */
interface StyledInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  leftIcon: React.ReactNode;
  rightSlot?: React.ReactNode;
  error?: string;
  helperText?: string;
}

const StyledInput: React.FC<StyledInputProps> = ({
  label,
  leftIcon,
  rightSlot,
  error,
  helperText,
  id,
  ...rest
}) => {
  const inputId = id || `input-${label.replace(/\s+/g, '-').toLowerCase()}`;
  return (
    <div className="auth2-field">
      <label className="auth2-label" htmlFor={inputId}>{label}</label>
      <div className={`auth2-input-wrap${error ? ' auth2-input-wrap--error' : ''}`}>
        <span className="auth2-input-icon" aria-hidden="true">{leftIcon}</span>
        <input id={inputId} className="auth2-input" {...rest} />
        {rightSlot && <span className="auth2-input-right">{rightSlot}</span>}
      </div>
      {error && <span className="auth2-field-error" role="alert">{error}</span>}
      {helperText && !error && <span className="auth2-field-hint">{helperText}</span>}
    </div>
  );
};

/* ── Eye toggle button ───────────────────────────────────────────────── */
const EyeToggle: React.FC<{ show: boolean; onToggle: () => void; label?: string }> = ({
  show, onToggle, label,
}) => (
  <button
    type="button"
    className="auth2-eye-btn"
    onClick={onToggle}
    aria-label={show ? `Hide ${label || 'password'}` : `Show ${label || 'password'}`}
    aria-pressed={show}
  >
    {show ? <EyeOff size={17} /> : <Eye size={17} />}
  </button>
);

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
  const [accountType, setAccountType] = useState<AccountType>('user');
  const [consent, setConsent] = useState(false);

  // Password visibility
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Field-level errors
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  // Reset password flow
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

  // Legal modal
  const [legalModal, setLegalModal] = useState<'terms' | 'privacy' | null>(null);

  // Sync mode with prop changes
  useEffect(() => {
    if (resetToken) {
      setActiveToken(resetToken);
      setMode('reset-password');
    }
  }, [resetToken]);

  // Verify reset token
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

      return () => { isMounted = false; };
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
    setConsent(false);
  };

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};

    if (!email.trim()) {
      errors.email = 'Email address is required.';
    } else if (!EMAIL_PATTERN.test(email.trim())) {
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
      } else {
        const policyError = passwordPolicyError(password);
        if (policyError) errors.password = policyError;
      }

      if (!confirmPassword) {
        errors.confirmPassword = 'Please confirm your password.';
      } else if (password !== confirmPassword) {
        errors.confirmPassword = 'Passwords do not match.';
      }

      if (!consent) {
        errors.consent = 'Please accept the Terms of Service and Privacy Policy to continue.';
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

    if (!validateForm()) return;

    setLoading(true);

    try {
      if (mode === 'login') {
        await login({ email: email.trim(), password, role: accountType });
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

    if (!email.trim() || !EMAIL_PATTERN.test(email.trim())) {
      setError('Please enter a valid registered email address.');
      return;
    }

    setLoading(true);

    try {
      const res = await api.auth.forgotPassword(email.trim());
      setSuccessMessage(
        res.message || 'If an account exists with this email, password reset instructions have been sent.'
      );
      if (res.previewUrl) setEmailPreviewUrl(res.previewUrl);
      if (res.resetToken) setDevResetToken(res.resetToken);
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

    const policyError = passwordPolicyError(newPassword);
    if (policyError) { setError(policyError); return; }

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
      const res = await api.auth.resetPassword({ token: activeToken, newPassword });
      setSuccessMessage(res.message || 'Password reset successfully! You can now log in.');
      if (onResetTokenConsumed) onResetTokenConsumed();
      if (res.email) setEmail(res.email);
      setPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      setError(err.message || 'Failed to reset password. The link may have expired.');
    } finally {
      setLoading(false);
    }
  };

  /* ── Shared feedback banners ─────────────────────────────────────────── */
  const errorBanner = error && (
    <div className="auth2-alert auth2-alert--error" role="alert">
      <AlertCircle size={16} aria-hidden="true" />
      <div className="auth2-alert-body">
        <span>{error}</span>
        {isDuplicateEmail && (
          <button
            type="button"
            className="auth2-alert-action"
            onClick={() => switchMode('login')}
          >
            Sign in with this email instead →
          </button>
        )}
      </div>
    </div>
  );

  const successBanner = successMessage && (
    <div className="auth2-alert auth2-alert--success" role="status">
      <CheckCircle2 size={16} aria-hidden="true" />
      <div className="auth2-alert-body">
        <span>{successMessage}</span>
        {emailPreviewUrl && (
          <a
            href={emailPreviewUrl}
            target="_blank"
            rel="noreferrer"
            className="auth2-email-preview-link"
          >
            <span>View Sent Email (Dev Preview)</span>
            <ExternalLink size={13} aria-hidden="true" />
          </a>
        )}
        {devResetToken && mode === 'forgot-password' && (
          <button
            type="button"
            className="auth2-alert-action"
            onClick={() => {
              setActiveToken(devResetToken);
              switchMode('reset-password');
            }}
          >
            Instant reset link (local test)
          </button>
        )}
      </div>
    </div>
  );

  /* ════════════════════════════════════════════════════════════════════════
     RENDER
  ════════════════════════════════════════════════════════════════════════ */
  return (
    <div className="auth2-page">
      <div className="auth2-scroll-area">
        <AuthBrandHeader onBack={onBackToLanding} />

        {/* ── VIEW: LOGIN ────────────────────────────────────────────── */}
        {mode === 'login' && (
          <div className="auth2-container animate-fade-in">
            {/* Icon header */}
            <div className="auth2-icon-header">
              <div className="auth2-icon-badge auth2-icon-badge--green" aria-hidden="true">
                <Lock size={28} />
              </div>
              <h1 className="auth2-title">Welcome Back</h1>
              <p className="auth2-subtitle">
                Sign in to your ExpenseMate account and continue your financial journey.
              </p>
            </div>

            {errorBanner}
            {successBanner}

            <form className="auth2-form" onSubmit={handleLoginOrRegister} noValidate>
              {/* Account type selector */}
              <div className="auth2-field">
                <span className="auth2-label">Account Type</span>
                <div className="auth2-type-selector" role="radiogroup" aria-label="Account type">
                  <button
                    type="button"
                    role="radio"
                    aria-checked={accountType === 'user'}
                    className={`auth2-type-btn${accountType === 'user' ? ' auth2-type-btn--active' : ''}`}
                    onClick={() => setAccountType('user')}
                    id="auth-type-user"
                  >
                    <User size={16} aria-hidden="true" />
                    <span>User</span>
                  </button>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={accountType === 'admin'}
                    className={`auth2-type-btn${accountType === 'admin' ? ' auth2-type-btn--active' : ''}`}
                    onClick={() => setAccountType('admin')}
                    id="auth-type-admin"
                  >
                    <ShieldCheck size={16} aria-hidden="true" />
                    <span>Admin</span>
                  </button>
                </div>
                {accountType === 'admin' && (
                  <div className="auth2-role-note">
                    <ShieldCheck size={13} aria-hidden="true" />
                    <span>Administrator access is verified securely on the server after sign in.</span>
                  </div>
                )}
              </div>

              <StyledInput
                label="Email Address"
                id="login-email"
                type="email"
                placeholder="name@example.com"
                leftIcon={<Mail size={16} />}
                value={email}
                error={fieldErrors.email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (fieldErrors.email) setFieldErrors(p => ({ ...p, email: '' }));
                }}
                required
                autoComplete="email"
                inputMode="email"
                autoCapitalize="none"
                spellCheck={false}
              />

              <div>
                <StyledInput
                  label="Password"
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Your password"
                  leftIcon={<Lock size={16} />}
                  rightSlot={<EyeToggle show={showPassword} onToggle={() => setShowPassword(v => !v)} />}
                  value={password}
                  error={fieldErrors.password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (fieldErrors.password) setFieldErrors(p => ({ ...p, password: '' }));
                  }}
                  required
                  autoComplete="current-password"
                />
                <div className="auth2-forgot-row">
                  <button
                    type="button"
                    className="auth2-forgot-btn"
                    onClick={() => switchMode('forgot-password')}
                  >
                    Forgot Password?
                  </button>
                </div>
              </div>

              <button
                type="submit"
                id="login-submit-btn"
                className="auth2-submit-btn"
                disabled={loading}
              >
                {loading ? (
                  <span className="auth2-spinner" aria-hidden="true" />
                ) : null}
                <span>Sign In</span>
                {!loading && <span className="auth2-btn-arrow" aria-hidden="true">→</span>}
              </button>
            </form>

            {/* Divider + switch */}
            <div className="auth2-divider"><span>or</span></div>
            <div className="auth2-switch">
              Don't have an account?{' '}
              <button type="button" onClick={() => switchMode('register')}>Create one</button>
            </div>

            {/* Security section */}
            <div className="auth2-security-card">
              <div className="auth2-security-icon" aria-hidden="true">
                <ShieldCheck size={20} />
              </div>
              <div>
                <p className="auth2-security-title">Your data is safe with us</p>
                <p className="auth2-security-desc">
                  We use industry-standard security measures to protect your information.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* ── VIEW: REGISTER ─────────────────────────────────────────── */}
        {mode === 'register' && (
          <div className="auth2-container animate-fade-in">
            {/* Icon header */}
            <div className="auth2-icon-header">
              <div className="auth2-icon-badge auth2-icon-badge--green" aria-hidden="true">
                <User size={28} />
              </div>
              <h1 className="auth2-title">Create an Account</h1>
              <p className="auth2-subtitle">
                Start your journey to organized budgeting and wealth tracking.
              </p>
            </div>

            {errorBanner}
            {successBanner}

            <form className="auth2-form" onSubmit={handleLoginOrRegister} noValidate>
              <StyledInput
                label="Full Name"
                id="register-name"
                type="text"
                placeholder="e.g. Sayed Sinan"
                leftIcon={<User size={16} />}
                value={name}
                error={fieldErrors.name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (fieldErrors.name) setFieldErrors(p => ({ ...p, name: '' }));
                }}
                required
                autoComplete="name"
                autoCapitalize="words"
              />

              <StyledInput
                label="Email Address"
                id="register-email"
                type="email"
                placeholder="name@example.com"
                leftIcon={<Mail size={16} />}
                value={email}
                error={fieldErrors.email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (fieldErrors.email) setFieldErrors(p => ({ ...p, email: '' }));
                }}
                required
                autoComplete="email"
                inputMode="email"
                autoCapitalize="none"
                spellCheck={false}
              />

              <StyledInput
                label="Password"
                id="register-password"
                type={showPassword ? 'text' : 'password'}
                placeholder="Create a strong password"
                leftIcon={<Lock size={16} />}
                rightSlot={<EyeToggle show={showPassword} onToggle={() => setShowPassword(v => !v)} />}
                value={password}
                error={fieldErrors.password}
                helperText="At least 8 characters with a mix of letters, numbers and symbols."
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (fieldErrors.password) setFieldErrors(p => ({ ...p, password: '' }));
                }}
                required
                autoComplete="new-password"
              />

              <StyledInput
                label="Confirm Password"
                id="register-confirm-password"
                type={showConfirmPassword ? 'text' : 'password'}
                placeholder="Re-enter your password"
                leftIcon={<Lock size={16} />}
                rightSlot={<EyeToggle show={showConfirmPassword} onToggle={() => setShowConfirmPassword(v => !v)} label="confirm password" />}
                value={confirmPassword}
                error={fieldErrors.confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  if (fieldErrors.confirmPassword) setFieldErrors(p => ({ ...p, confirmPassword: '' }));
                }}
                required
                autoComplete="new-password"
              />

              {/* Currency dropdown */}
              <div className="auth2-field">
                <label className="auth2-label" htmlFor="register-currency">Preferred Currency Symbol</label>
                <div className="auth2-currency-wrap">
                  <span className="auth2-currency-icon" aria-hidden="true">
                    {currency === '₹' ? '₹' : currency === '$' ? '$' : currency === '€' ? '€' : currency === '£' ? '£' : currency === '¥' ? '¥' : currency}
                  </span>
                  <select
                    id="register-currency"
                    className="auth2-currency-select"
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                  >
                    <option value="₹">INR - Indian Rupee</option>
                    <option value="$">USD - US Dollar</option>
                    <option value="€">EUR - Euro</option>
                    <option value="£">GBP - British Pound</option>
                    <option value="¥">JPY - Japanese Yen</option>
                    <option value="A$">AUD - Australian Dollar</option>
                    <option value="C$">CAD - Canadian Dollar</option>
                    <option value="AED">AED - UAE Dirham</option>
                  </select>
                  <span className="auth2-currency-chevron" aria-hidden="true">▾</span>
                </div>
              </div>

              {/* Consent */}
              <div>
                <div className="auth2-consent">
                  <input
                    id="register-consent"
                    type="checkbox"
                    checked={consent}
                    onChange={(e) => {
                      setConsent(e.target.checked);
                      if (fieldErrors.consent) setFieldErrors(p => ({ ...p, consent: '' }));
                    }}
                    className="auth2-checkbox"
                  />
                  <label htmlFor="register-consent" className="auth2-consent-label">
                    I agree to the{' '}
                    <button
                      type="button"
                      className="auth2-legal-link"
                      onClick={(e) => { e.preventDefault(); e.stopPropagation(); setLegalModal('terms'); }}
                    >
                      Terms of Service
                    </button>
                    {' '}and{' '}
                    <button
                      type="button"
                      className="auth2-legal-link"
                      onClick={(e) => { e.preventDefault(); e.stopPropagation(); setLegalModal('privacy'); }}
                    >
                      Privacy Policy
                    </button>
                  </label>
                </div>
                {fieldErrors.consent && (
                  <span className="auth2-field-error" role="alert">{fieldErrors.consent}</span>
                )}
              </div>

              <button
                type="submit"
                id="register-submit-btn"
                className="auth2-submit-btn"
                disabled={loading}
              >
                {loading ? (
                  <span className="auth2-spinner" aria-hidden="true" />
                ) : null}
                <span>Create Free Account</span>
                {!loading && <span className="auth2-btn-arrow" aria-hidden="true">→</span>}
              </button>
            </form>

            <div className="auth2-switch auth2-switch--bottom">
              Already have an account?{' '}
              <button type="button" onClick={() => switchMode('login')}>Sign In</button>
            </div>
          </div>
        )}

        {/* ── VIEW: FORGOT PASSWORD ──────────────────────────────────── */}
        {mode === 'forgot-password' && (
          <div className="auth2-container animate-fade-in">
            <div className="auth2-icon-header">
              <div className="auth2-icon-badge auth2-icon-badge--green" aria-hidden="true">
                <Mail size={28} />
              </div>
              <h1 className="auth2-title">Forgot Password</h1>
              <p className="auth2-subtitle">
                Enter your email and we'll send password recovery instructions.
              </p>
            </div>

            {errorBanner}
            {successBanner}

            <form className="auth2-form" onSubmit={handleForgotPassword} noValidate>
              <StyledInput
                label="Account Email Address"
                id="forgot-email"
                type="email"
                placeholder="Enter your registered email"
                leftIcon={<Mail size={16} />}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoFocus
                autoComplete="email"
                inputMode="email"
                helperText="We will send a secure password reset link to this address."
              />

              <button
                type="submit"
                id="forgot-submit-btn"
                className="auth2-submit-btn"
                disabled={loading}
              >
                {loading && <span className="auth2-spinner" aria-hidden="true" />}
                <span>Send Reset Link</span>
              </button>

              <button
                type="button"
                className="auth2-ghost-btn"
                onClick={() => switchMode('login')}
              >
                <ArrowLeft size={16} aria-hidden="true" />
                <span>Back to Sign In</span>
              </button>
            </form>
          </div>
        )}

        {/* ── VIEW: RESET PASSWORD ───────────────────────────────────── */}
        {mode === 'reset-password' && (
          <div className="auth2-container animate-fade-in">
            <div className="auth2-icon-header">
              <div className="auth2-icon-badge auth2-icon-badge--green" aria-hidden="true">
                <Lock size={28} />
              </div>
              <h1 className="auth2-title">Set New Password</h1>
              <p className="auth2-subtitle">
                {tokenVerifiedEmail
                  ? `Create a secure new password for ${tokenVerifiedEmail}`
                  : 'Choose a strong, new password for your account.'}
              </p>
            </div>

            {errorBanner}
            {successBanner}

            {tokenVerifying ? (
              <div className="auth2-verifying">
                <span className="auth2-spinner auth2-spinner--lg" aria-hidden="true" />
                <span>Verifying reset link…</span>
              </div>
            ) : successMessage ? (
              <div className="auth2-form" style={{ gap: '16px', display: 'flex', flexDirection: 'column' }}>
                <p className="auth2-subtitle" style={{ margin: 0 }}>
                  Your password has been updated. Please sign in with your new credentials.
                </p>
                <button
                  type="button"
                  className="auth2-submit-btn"
                  onClick={() => switchMode('login')}
                >
                  Proceed to Sign In
                </button>
              </div>
            ) : (
              <form className="auth2-form" onSubmit={handleResetPassword} noValidate>
                <StyledInput
                  label="New Password"
                  id="reset-new-password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Create a strong password"
                  leftIcon={<Lock size={16} />}
                  rightSlot={<EyeToggle show={showPassword} onToggle={() => setShowPassword(v => !v)} />}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                  autoFocus
                  helperText="8+ characters, 1 letter, 1 number"
                />

                <StyledInput
                  label="Confirm New Password"
                  id="reset-confirm-password"
                  type={showConfirmPassword ? 'text' : 'password'}
                  placeholder="Re-enter your new password"
                  leftIcon={<Lock size={16} />}
                  rightSlot={<EyeToggle show={showConfirmPassword} onToggle={() => setShowConfirmPassword(v => !v)} label="confirm password" />}
                  value={resetConfirmPassword}
                  onChange={(e) => setResetConfirmPassword(e.target.value)}
                  required
                />

                <button
                  type="submit"
                  id="reset-submit-btn"
                  className="auth2-submit-btn"
                  disabled={loading}
                >
                  {loading && <span className="auth2-spinner" aria-hidden="true" />}
                  <span>Update Password</span>
                </button>

                <button
                  type="button"
                  className="auth2-ghost-btn"
                  onClick={() => switchMode('login')}
                >
                  <ArrowLeft size={16} aria-hidden="true" />
                  <span>Back to Sign In</span>
                </button>
              </form>
            )}
          </div>
        )}
      </div>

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
