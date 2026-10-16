import React from 'react';

export interface BadgeProps {
  children: React.ReactNode;
  variant?: 'income' | 'expense' | 'ai' | 'neutral' | 'warning' | 'admin';
  icon?: React.ReactNode;
  style?: React.CSSProperties;
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'neutral',
  icon,
  style = {},
}) => {
  const styles: Record<string, { bg: string; color: string; border: string }> = {
    income: {
      bg: 'var(--income-bg)',
      color: 'var(--income-color)',
      border: 'var(--income-border)',
    },
    expense: {
      bg: 'var(--expense-bg)',
      color: 'var(--expense-color)',
      border: 'var(--expense-border)',
    },
    ai: {
      bg: 'var(--ai-bg)',
      color: 'var(--ai-primary)',
      border: 'var(--ai-border)',
    },
    warning: {
      bg: 'var(--warning-bg)',
      color: 'var(--warning-color)',
      border: 'rgba(245, 158, 11, 0.3)',
    },
    admin: {
      bg: 'rgba(168, 85, 247, 0.15)',
      color: '#c084fc',
      border: 'rgba(168, 85, 247, 0.3)',
    },
    neutral: {
      bg: 'var(--bg-badge)',
      color: 'var(--text-muted)',
      border: 'var(--border-subtle)',
    },
  };

  const selected = styles[variant] || styles.neutral;

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '5px',
        padding: '3px 9px',
        borderRadius: 'var(--radius-full)',
        fontSize: '12px',
        fontWeight: 600,
        backgroundColor: selected.bg,
        color: selected.color,
        border: `1px solid ${selected.border}`,
        ...style,
      }}
    >
      {icon && <span style={{ display: 'inline-flex' }}>{icon}</span>}
      {children}
    </span>
  );
};
