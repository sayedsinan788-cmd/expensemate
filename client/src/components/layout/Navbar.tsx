import React from 'react';
import { Menu, Plus, Bot } from 'lucide-react';
import { Button } from '../common/Button';
import { useAuth } from '../../context/AuthContext';
import { SyncIndicator } from './SyncIndicator';

export interface NavbarProps {
  currentPage: string;
  onOpenMobileMenu: () => void;
  onOpenAddModal: () => void;
  onNavigate: (page: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentPage,
  onOpenMobileMenu,
  onOpenAddModal,
  onNavigate,
}) => {
  const { user } = useAuth();

  const getPageTitle = (page: string, isMobile = false) => {
    if (isMobile) {
      const mobileTitles: Record<string, string> = {
        dashboard: 'Overview',
        transactions: 'History',
        'detected-expenses': 'Detected',
        budgets: 'Budgets',
        'savings-goals': 'Goals',
        analytics: 'Analytics',
        'ai-assistant': 'AI Advisor',
        profile: 'Profile',
        settings: 'Settings',
        admin: 'Admin',
      };
      return mobileTitles[page] || 'ExpenseMate';
    }

    const titles: Record<string, string> = {
      dashboard: 'Financial Overview',
      transactions: 'Transaction History',
      'detected-expenses': 'Detected Expenses',
      budgets: 'Monthly & Category Budgets',
      'savings-goals': 'Savings Goals Tracker',
      analytics: 'Financial Analytics & Insights',
      'ai-assistant': 'AI Financial Assistant',
      profile: 'Account Profile',
      settings: 'System & Security Settings',
      admin: 'Administration Management',
    };
    return titles[page] || 'ExpenseMate';
  };

  return (
    <header
      className="global-app-header"
      style={{
        minHeight: '62px',
        backgroundColor: 'var(--bg-app)',
        borderBottom: '1px solid var(--border-subtle)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 16px',
        paddingTop: 'env(safe-area-inset-top, 0px)',
        position: 'sticky',
        top: 0,
        zIndex: 30,
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
        gap: '8px',
        width: '100%',
        maxWidth: '100vw',
        boxSizing: 'border-box',
      }}
    >
      {/* Left side: Menu button + Title */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0, flex: '1 1 auto' }}>
        <button
          onClick={onOpenMobileMenu}
          className="mobile-only-btn"
          style={{
            display: 'none',
            color: 'var(--text-main)',
            width: '40px',
            height: '40px',
            borderRadius: 'var(--radius-sm)',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            cursor: 'pointer',
            backgroundColor: 'var(--bg-card)',
            border: '1px solid var(--border-subtle)',
          }}
          aria-label="Open mobile navigation"
        >
          <Menu size={20} />
        </button>

        <div style={{ minWidth: 0, overflow: 'hidden' }}>
          <h1
            style={{
              fontSize: '17px',
              fontWeight: 700,
              color: 'var(--text-main)',
              lineHeight: 1.25,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            <span className="hide-on-mobile">{getPageTitle(currentPage, false)}</span>
            <span className="show-on-mobile" style={{ display: 'none' }}>{getPageTitle(currentPage, true)}</span>
          </h1>
          <span
            className="hide-on-mobile"
            style={{
              fontSize: '12px',
              color: 'var(--text-dim)',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              display: 'block',
              marginTop: '1px',
            }}
          >
            Welcome back, {user?.name || 'Explorer'}
          </span>
        </div>
      </div>

      {/* Right side: Sync, Ask AI, Add Transaction */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
        <SyncIndicator />

        <Button
          variant="ai"
          size="sm"
          icon={<Bot size={15} />}
          onClick={() => onNavigate('ai-assistant')}
          className="desktop-ai-btn hide-on-mobile"
        >
          Ask AI
        </Button>

        {/* Desktop Add Button */}
        <div className="hide-on-mobile">
          <Button
            variant="primary"
            size="sm"
            icon={<Plus size={16} />}
            onClick={onOpenAddModal}
          >
            Add Transaction
          </Button>
        </div>

        {/* Mobile Compact Add Button */}
        <div className="show-on-mobile" style={{ display: 'none' }}>
          <Button
            variant="primary"
            size="sm"
            icon={<Plus size={16} />}
            onClick={onOpenAddModal}
            aria-label="Add Transaction"
            style={{ padding: '6px 10px', height: '34px' }}
          >
            Add
          </Button>
        </div>
      </div>
    </header>
  );
};
