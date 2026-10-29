import React from 'react';
import { LayoutDashboard, ArrowLeftRight, ScanLine, Plus, Settings } from 'lucide-react';

export interface BottomNavProps {
  currentPage: string;
  onNavigate: (page: string) => void;
  onOpenAddModal: () => void;
  onOpenMore: () => void;
}

interface Item {
  id: string;
  label: string;
  icon: React.ComponentType<{ size?: number | string }>;
}

/**
 * Mobile-only bottom navigation with a central "add" action. Hidden on desktop
 * (the sidebar takes over) via the `.bottom-nav-container` media rule below.
 */
export const BottomNav: React.FC<BottomNavProps> = ({
  currentPage,
  onNavigate,
  onOpenAddModal,
  onOpenMore,
}) => {
  if (currentPage === 'admin') {
    return null;
  }

  const leftItems: Item[] = [
    { id: 'dashboard', label: 'Home', icon: LayoutDashboard },
    { id: 'transactions', label: 'History', icon: ArrowLeftRight },
  ];

  const rightItems: Item[] = [
    { id: 'detected-expenses', label: 'Detected', icon: ScanLine },
    { id: '__more', label: 'More', icon: Settings },
  ];

  const renderItem = (item: Item) => {
    const isActive = currentPage === item.id;
    const Icon = item.icon;
    return (
      <button
        key={item.id}
        onClick={() => (item.id === '__more' ? onOpenMore() : onNavigate(item.id))}
        aria-label={item.label}
        aria-current={isActive ? 'page' : undefined}
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '2px',
          height: '56px',
          padding: '4px 0',
          background: 'none',
          border: 'none',
          color: isActive ? 'var(--income-color)' : 'var(--text-dim)',
          fontSize: '11px',
          fontWeight: isActive ? 700 : 500,
          cursor: 'pointer',
          transition: 'color var(--transition-fast), transform var(--transition-fast)',
          WebkitTapHighlightColor: 'transparent',
          position: 'relative',
        }}
      >
        <Icon size={20} />
        <span style={{ lineHeight: 1 }}>{item.label}</span>
        {isActive && (
          <span
            style={{
              position: 'absolute',
              bottom: '4px',
              width: '16px',
              height: '2px',
              borderRadius: '2px',
              backgroundColor: 'var(--income-color)',
            }}
          />
        )}
      </button>
    );
  };

  return (
    <nav
      className="bottom-nav-container"
      aria-label="Mobile Navigation"
      style={{
        position: 'fixed',
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 45,
        backgroundColor: 'var(--bg-sidebar)',
        borderTop: '1px solid var(--border-subtle)',
        paddingBottom: 'env(safe-area-inset-bottom, 0px)',
        boxShadow: '0 -4px 20px rgba(0, 0, 0, 0.25)',
        width: '100%',
        maxWidth: '100vw',
        boxSizing: 'border-box',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          height: '60px',
          maxWidth: '540px',
          margin: '0 auto',
          position: 'relative',
        }}
      >
        {/* Slots 1 & 2: Home, History */}
        {leftItems.map(renderItem)}

        {/* Slot 3: Center Add button */}
        <div
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            height: '56px',
            position: 'relative',
          }}
        >
          <button
            onClick={onOpenAddModal}
            aria-label="Add new transaction"
            style={{
              position: 'absolute',
              top: '-18px',
              width: '50px',
              height: '50px',
              borderRadius: '50%',
              border: '3px solid var(--bg-sidebar)',
              background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 4px 16px rgba(16, 185, 129, 0.45)',
              cursor: 'pointer',
              transition: 'transform var(--transition-fast), box-shadow var(--transition-fast)',
              WebkitTapHighlightColor: 'transparent',
            }}
          >
            <Plus size={24} strokeWidth={2.5} />
          </button>
          <span
            style={{
              position: 'absolute',
              bottom: '5px',
              fontSize: '10.5px',
              fontWeight: 600,
              color: 'var(--text-dim)',
              lineHeight: 1,
            }}
          >
            Add
          </span>
        </div>

        {/* Slots 4 & 5: Detected, More */}
        {rightItems.map(renderItem)}
      </div>
    </nav>
  );
};

