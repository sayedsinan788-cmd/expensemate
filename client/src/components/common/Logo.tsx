import React from 'react';

export interface LogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showText?: boolean;
  showTagline?: boolean;
  taglineText?: string;
  onClick?: () => void;
  className?: string;
}

export const Logo: React.FC<LogoProps> = ({
  size = 'md',
  showText = true,
  showTagline = false,
  taglineText = 'TRACK • PLAN • SAVE BETTER',
  onClick,
  className = '',
}) => {
  const sizeMap = {
    sm: { icon: 32, font: 16, sub: 9, gap: 8, radius: 8 },
    md: { icon: 40, font: 19, sub: 10, gap: 10, radius: 10 },
    lg: { icon: 48, font: 22, sub: 11, gap: 12, radius: 12 },
    xl: { icon: 64, font: 28, sub: 12, gap: 14, radius: 16 },
  };

  const dim = sizeMap[size];

  return (
    <div
      onClick={onClick}
      className={`app-logo ${className}`}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: `${dim.gap}px`,
        cursor: onClick ? 'pointer' : 'default',
        userSelect: 'none',
      }}
    >
      {/* Logo Icon Badge */}
      <div
        style={{
          width: `${dim.icon}px`,
          height: `${dim.icon}px`,
          borderRadius: `${dim.radius}px`,
          overflow: 'hidden',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#ffffff',
          boxShadow: '0 4px 12px rgba(16, 185, 129, 0.25)',
          border: '1px solid rgba(255, 255, 255, 0.2)',
          flexShrink: 0,
        }}
      >
        <img
          src="/logo-icon.png"
          alt="ExpenseMate Logo"
          style={{
            width: '92%',
            height: '92%',
            objectFit: 'contain',
          }}
        />
      </div>

      {/* Brand Typography */}
      {showText && (
        <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.15 }}>
          <span
            style={{
              fontSize: `${dim.font}px`,
              fontWeight: 800,
              letterSpacing: '-0.02em',
              color: 'var(--text-main)',
            }}
          >
            Expense
            <span style={{ color: '#2d6a4f', marginLeft: '1px' }}>Mate</span>
          </span>

          {showTagline && (
            <span
              style={{
                fontSize: `${dim.sub}px`,
                fontWeight: 600,
                color: 'var(--text-dim)',
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                marginTop: '3px',
              }}
            >
              {taglineText}
            </span>
          )}
        </div>
      )}
    </div>
  );
};

export default Logo;
