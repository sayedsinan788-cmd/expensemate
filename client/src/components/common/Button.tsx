import React from 'react';
import { Loader2 } from 'lucide-react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost' | 'ai' | 'success' | 'outline';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  icon?: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  icon,
  className = '',
  disabled,
  style,
  ...props
}) => {
  const getStyles = (): React.CSSProperties => {
    const base: React.CSSProperties = {
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '8px',
      fontWeight: 600,
      borderRadius: 'var(--radius-md)',
      transition: 'all var(--transition-fast)',
      userSelect: 'none',
      cursor: disabled || loading ? 'not-allowed' : 'pointer',
      opacity: disabled || loading ? 0.65 : 1,
      outline: 'none',
      border: '1px solid transparent',
      position: 'relative',
      whiteSpace: 'nowrap',
    };

    const sizeStyles = {
      sm: { padding: '6px 12px', fontSize: '13px' },
      md: { padding: '10px 18px', fontSize: '14px' },
      lg: { padding: '14px 24px', fontSize: '16px' },
    }[size];

    const variants: Record<string, React.CSSProperties> = {
      primary: {
        background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
        color: '#ffffff',
        boxShadow: '0 4px 14px rgba(16, 185, 129, 0.35)',
      },
      secondary: {
        background: 'var(--bg-card)',
        color: 'var(--text-main)',
        borderColor: 'var(--border-subtle)',
      },
      outline: {
        background: 'transparent',
        color: 'var(--text-main)',
        borderColor: 'var(--border-medium)',
      },
      danger: {
        background: 'linear-gradient(135deg, #f43f5e 0%, #e11d48 100%)',
        color: '#ffffff',
        boxShadow: '0 4px 14px rgba(244, 63, 94, 0.35)',
      },
      ghost: {
        background: 'transparent',
        color: 'var(--text-muted)',
      },
      ai: {
        background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
        color: '#ffffff',
        boxShadow: '0 4px 14px rgba(99, 102, 241, 0.35)',
      },
      success: {
        background: 'rgba(16, 185, 129, 0.15)',
        color: '#10b981',
        borderColor: 'rgba(16, 185, 129, 0.3)',
      },
    };

    const selectedVariant = variants[variant] || {
      background: 'var(--bg-card)',
      color: 'var(--text-main)',
    };

    return { ...base, ...sizeStyles, ...selectedVariant, ...style };
  };

  return (
    <button
      style={getStyles()}
      disabled={disabled || loading}
      className={`btn-component ${className}`}
      {...props}
    >
      {loading ? (
        <Loader2 size={size === 'sm' ? 14 : 18} className="animate-spin" />
      ) : (
        icon && <span style={{ display: 'inline-flex' }}>{icon}</span>
      )}
      {children}
    </button>
  );
};
