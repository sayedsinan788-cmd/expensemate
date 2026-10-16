import React from 'react';

export interface CardProps {
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
  glow?: 'income' | 'expense' | 'ai' | 'none';
}

export const Card: React.FC<CardProps> = ({
  title,
  subtitle,
  action,
  children,
  className = '',
  style = {},
  glow = 'none',
}) => {
  const glowStyles: Record<string, string> = {
    income: '0 0 24px rgba(16, 185, 129, 0.12)',
    expense: '0 0 24px rgba(244, 63, 94, 0.12)',
    ai: '0 0 24px rgba(99, 102, 241, 0.15)',
    none: 'none',
  };

  return (
    <div
      className={`glass-panel ${className}`}
      style={{
        padding: '24px',
        boxShadow: glowStyles[glow] !== 'none' ? `${glowStyles[glow]}, var(--shadow-sm)` : 'var(--shadow-sm)',
        display: 'flex',
        flexDirection: 'column',
        ...style,
      }}
    >
      {(title || subtitle || action) && (
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            marginBottom: '18px',
            gap: '12px',
          }}
        >
          <div>
            {title && (
              <h3 style={{ fontSize: '17px', fontWeight: 600, color: 'var(--text-main)' }}>
                {title}
              </h3>
            )}
            {subtitle && (
              <p style={{ fontSize: '13px', color: 'var(--text-dim)', marginTop: '2px' }}>
                {subtitle}
              </p>
            )}
          </div>
          {action && <div style={{ display: 'flex', alignItems: 'center' }}>{action}</div>}
        </div>
      )}
      <div style={{ flex: 1 }}>{children}</div>
    </div>
  );
};
