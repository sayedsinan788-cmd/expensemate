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
  const items: Item[] = [
    { id: 'dashboard', label: 'Home', icon: LayoutDashboard },
    { id: 'transactions', label: 'History', icon: ArrowLeftRight },
    { id: 'detected-expenses', label: 'Detected', icon: ScanLine },
  ];

  const trailingItem: Item = { id: '__more', label: 'More', icon: Settings };

  const renderItem = (item: Item) => {
    const isActive = currentPage === item.id;
    const Icon = item.icon;
    return (
      <button
        key={item.id}
        onClick={() => (item.id === '__more' ? onOpenMore() : onNavigate(item.id))}
        aria-label={item.label}
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '3px',
          padding: '8px 0',
          background: 'none',
          border: 'none',
          color: isActive ? 'var(--income-color)' : 'var(--text-dim)',
          fontSize: '10.5px',
          fontWeight: isActive ? 700 : 500,
          cursor: 'pointer',
        }}
      >
        <Icon size={22} />
        <span>{item.label}</span>
      </button>
    );
  };

  return (
    <div
      className="bottom-nav-container"
      style={{
        position: 'fixed',
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 45,
        backgroundColor: 'var(--bg-sidebar)',
        borderTop: '1px solid var(--border-subtle)',
        paddingBottom: 'env(safe-area-inset-bottom, 0px)',
        boxShadow: '0 -4px 20px rgba(0,0,0,0.18)',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', position: 'relative' }}>
        {items.map(renderItem)}

        {/* Center add button */}
        <div style={{ flex: 1, display: 'flex', justifyContent: 'center' }}>
          <button
            onClick={onOpenAddModal}
            aria-label="Add transaction"
            style={{
              marginTop: '-26px',
              width: '56px',
              height: '56px',
              borderRadius: '50%',
              border: '4px solid var(--bg-sidebar)',
              background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 6px 18px rgba(16, 185, 129, 0.5)',
              cursor: 'pointer',
            }}
          >
            <Plus size={26} />
          </button>
        </div>

        {renderItem(trailingItem)}
      </div>
    </div>
  );
};
