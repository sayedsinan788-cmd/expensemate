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

  const getPageTitle = (page: string) => {
    const titles: Record<string, string> = {
      dashboard: 'Financial Overview',
      transactions: 'Transaction History',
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
      style={{
        minHeight: '70px',
        backgroundColor: 'var(--bg-app)',
        borderBottom: '1px solid var(--border-subtle)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 24px',
        paddingTop: 'env(safe-area-inset-top, 0px)',
        position: 'sticky',
        top: 0,
        zIndex: 30,
        backdropFilter: 'blur(12px)',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
        <button
          onClick={onOpenMobileMenu}
          className="mobile-only-btn"
          style={{
            display: 'none',
            color: 'var(--text-main)',
            padding: '6px',
            borderRadius: 'var(--radius-sm)',
            alignItems: 'center',
            justifyContent: 'center',
          }}
          aria-label="Open mobile navigation"
        >
          <Menu size={22} />
        </button>

        <div>
          <h1 style={{ fontSize: '19px', fontWeight: 700, color: 'var(--text-main)' }}>
            {getPageTitle(currentPage)}
          </h1>
          <span style={{ fontSize: '12px', color: 'var(--text-dim)' }}>
            Welcome back, {user?.name || 'Explorer'}
          </span>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <SyncIndicator />

        <Button
          variant="ai"
          size="sm"
          icon={<Bot size={15} />}
          onClick={() => onNavigate('ai-assistant')}
          className="desktop-ai-btn"
        >
          Ask AI
        </Button>

        <Button
          variant="primary"
          size="sm"
          icon={<Plus size={16} />}
          onClick={onOpenAddModal}
        >
          Add Transaction
        </Button>
      </div>
    </header>
  );
};
