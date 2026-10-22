import React, { useState } from 'react';

export interface LogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  variant?: 'full' | 'icon';
  showTagline?: boolean;
  taglineText?: string;
  onClick?: () => void;
  className?: string;
}

const sizeMap = {
  sm: { lockup: 22, icon: 32, sub: 9, radius: 8 },
  md: { lockup: 28, icon: 40, sub: 10, radius: 10 },
  lg: { lockup: 36, icon: 48, sub: 11, radius: 12 },
  xl: { lockup: 48, icon: 64, sub: 12, radius: 16 },
};

export const Logo: React.FC<LogoProps> = ({
  size = 'md',
  variant = 'full',
  showTagline = false,
  taglineText = 'TRACK • PLAN • SAVE BETTER',
  onClick,
  className = '',
}) => {
  const dim = sizeMap[size];
  const [lockupFailed, setLockupFailed] = useState(false);
  const showLockup = variant === 'full' && !lockupFailed;

  return (
    <div
      onClick={onClick}
      className={`app-logo ${className}`}
      style={{
        display: 'inline-flex',
        flexDirection: 'column',
        alignItems: 'flex-start',
        gap: showTagline ? '5px' : 0,
        cursor: onClick ? 'pointer' : 'default',
        userSelect: 'none',
      }}
    >
      {showLockup ? (
        <img
          src="/logo-full.png"
          alt="ExpenseMate"
          onError={() => setLockupFailed(true)}
          style={{
            height: `${dim.lockup}px`,
            width: 'auto',
            maxWidth: '100%',
            objectFit: 'contain',
            display: 'block',
          }}
        />
      ) : (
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
            alt="ExpenseMate"
            style={{
              width: '92%',
              height: '92%',
              objectFit: 'contain',
            }}
          />
        </div>
      )}

      {showTagline && (
        <span
          style={{
            fontSize: `${dim.sub}px`,
            fontWeight: 600,
            color: 'var(--text-dim)',
            letterSpacing: '0.08em',
            textTransform: 'uppercase',
          }}
        >
          {taglineText}
        </span>
      )}
    </div>
  );
};

export default Logo;
