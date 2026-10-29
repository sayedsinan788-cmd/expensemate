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
  sm: { lockup: 26, icon: 28, sub: 9 },
  md: { lockup: 34, icon: 36, sub: 10 },
  lg: { lockup: 44, icon: 46, sub: 11 },
  xl: { lockup: 56, icon: 58, sub: 12 },
};

/**
 * High-fidelity SVG Wallet Icon mark matching the ExpenseMate official logo.
 */
export const WalletLogoIcon: React.FC<{ size?: number; className?: string }> = ({
  size = 36,
  className = '',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 100 100"
    fill="none"
    className={className}
    style={{ display: 'block', flexShrink: 0 }}
    aria-hidden="true"
  >
    {/* Card peeking from top fold */}
    <path
      d="M28 26 L64 12 C67.5 10.5 71.5 12.5 72.5 16.5 L75.5 26"
      stroke="#10B981"
      strokeWidth="6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    {/* Main wallet body */}
    <rect
      x="10"
      y="26"
      width="80"
      height="58"
      rx="14"
      stroke="#10B981"
      strokeWidth="6"
    />
    {/* Financial bar chart inside */}
    <rect x="22" y="58" width="8" height="16" rx="3.5" fill="#10B981" />
    <rect x="35" y="46" width="8" height="28" rx="3.5" fill="#10B981" />
    <rect x="48" y="38" width="8" height="36" rx="3.5" fill="#10B981" />
    {/* Clasp tab on right with snap */}
    <path
      d="M68 46 H86 C91 46 93.5 49.5 93.5 55 C93.5 60.5 91 64 86 64 H68"
      stroke="#10B981"
      strokeWidth="6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="80" cy="55" r="4" fill="#10B981" />
    <circle cx="80" cy="55" r="1.8" fill="currentColor" opacity="0.6" />
  </svg>
);

export const Logo: React.FC<LogoProps> = ({
  size = 'md',
  variant = 'full',
  showTagline = false,
  taglineText = 'TRACK • PLAN • SAVE',
  onClick,
  className = '',
}) => {
  const dim = sizeMap[size];
  const [imgFailed, setImgFailed] = useState(false);
  const showFullLockup = variant === 'full';

  return (
    <div
      onClick={onClick}
      className={`app-logo ${className}`}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={onClick ? (e) => e.key === 'Enter' && onClick() : undefined}
      style={{
        display: 'inline-flex',
        flexDirection: 'column',
        alignItems: 'flex-start',
        cursor: onClick ? 'pointer' : 'default',
        userSelect: 'none',
        background: 'transparent',
      }}
    >
      {showFullLockup ? (
        !imgFailed ? (
          <img
            src="/logo-full.png"
            alt="ExpenseMate — Track • Plan • Save"
            onError={() => setImgFailed(true)}
            style={{
              height: `${dim.lockup}px`,
              width: 'auto',
              maxWidth: '100%',
              objectFit: 'contain',
              display: 'block',
              background: 'transparent',
            }}
          />
        ) : (
          /* High-fidelity Vector Fallback if PNG fails */
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '10px' }}>
            <WalletLogoIcon size={dim.lockup} />
            <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.1 }}>
              <span style={{ fontSize: `${Math.round(dim.lockup * 0.58)}px`, fontWeight: 800, letterSpacing: '-0.02em', color: 'var(--text-primary, #F8FAFC)' }}>
                Expense<span style={{ color: 'var(--income-color, #10B981)' }}>Mate</span>
              </span>
              <span style={{ fontSize: `${dim.sub}px`, fontWeight: 600, letterSpacing: '0.14em', color: 'var(--text-dim, #94A3B8)', marginTop: '2px', textTransform: 'uppercase' }}>
                TRACK • PLAN • SAVE
              </span>
            </div>
          </div>
        )
      ) : (
        /* Icon only mode: transparent, cleanly floating on dark sidebar */
        <div
          style={{
            width: `${dim.icon}px`,
            height: `${dim.icon}px`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: 'transparent',
            flexShrink: 0,
          }}
        >
          {!imgFailed ? (
            <img
              src="/logo-icon.png"
              alt="ExpenseMate"
              onError={() => setImgFailed(true)}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'contain',
                display: 'block',
                background: 'transparent',
              }}
            />
          ) : (
            <WalletLogoIcon size={dim.icon} />
          )}
        </div>
      )}

      {/* Optional separate tagline when icon mode is active and tagline is requested */}
      {showTagline && variant === 'icon' && (
        <span
          style={{
            fontSize: `${dim.sub}px`,
            fontWeight: 600,
            color: 'var(--text-dim, #94A3B8)',
            letterSpacing: '0.12em',
            textTransform: 'uppercase',
            marginTop: '4px',
          }}
        >
          {taglineText}
        </span>
      )}
    </div>
  );
};

export default Logo;
