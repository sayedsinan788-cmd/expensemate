import React from 'react';
import {
  LayoutDashboard,
  ArrowLeftRight,
  ScanLine,
  PieChart,
  Target,
  BarChart3,
  Bot,
  User,
  Settings,
  ShieldCheck,
  X,
  LogOut,
  Users,
  Tags,
  Sparkles,
  Activity,
  Sun,
  Moon,
  MessageSquarePlus,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { Logo } from '../common/Logo';

export interface MobileNavProps {
  isOpen: boolean;
  onClose: () => void;
  currentPage: string;
  onNavigate: (page: string) => void;
  adminTab?: string;
  onAdminTabChange?: (tab: string) => void;
}

export const MobileNav: React.FC<MobileNavProps> = ({
  isOpen,
  onClose,
  currentPage,
  onNavigate,
  adminTab = 'overview',
  onAdminTabChange,
}) => {
  const { user, isAdmin, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();

  if (!isOpen) return null;

  const isAdminView = currentPage === 'admin';

  const adminNavItems = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'users', label: 'User Management', icon: Users },
    { id: 'categories', label: 'Categories', icon: Tags },
    { id: 'feedback', label: 'User Feedback', icon: MessageSquarePlus },
    { id: 'ai', label: 'AI Configuration', icon: Sparkles },
    { id: 'system', label: 'System Health', icon: Activity },
    { id: 'audit', label: 'Security & Audit Logs', icon: ShieldCheck },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const userNavItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'transactions', label: 'Transactions', icon: ArrowLeftRight },
    { id: 'detected-expenses', label: 'Detected Expenses', icon: ScanLine },
    { id: 'budgets', label: 'Budgets', icon: PieChart },
    { id: 'savings-goals', label: 'Savings Goals', icon: Target },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    { id: 'ai-assistant', label: 'AI Assistant', icon: Bot, isAi: true },
    ...(isAdmin ? [{ id: 'admin', label: 'Admin Portal', icon: ShieldCheck, isAi: false }] : []),
    { id: 'feedback', label: 'Feedback', icon: MessageSquarePlus },
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.75)',
        backdropFilter: 'blur(4px)',
        zIndex: 50,
      }}
      onClick={onClose}
    >
      <div
        style={{
          width: '280px',
          height: '100%',
          backgroundColor: 'var(--bg-sidebar)',
          borderRight: '1px solid var(--border-subtle)',
          padding: '24px 16px',
          display: 'flex',
          flexDirection: 'column',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '20px',
            paddingBottom: '16px',
            borderBottom: '1px solid var(--border-subtle)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Logo size="sm" showTagline={false} />
            {isAdminView && (
              <span
                style={{
                  fontSize: '10px',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  padding: '2px 6px',
                  borderRadius: 'var(--radius-full)',
                  backgroundColor: 'rgba(16, 185, 129, 0.15)',
                  color: 'var(--income-color)',
                  border: '1px solid rgba(16, 185, 129, 0.3)',
                }}
              >
                Admin
              </span>
            )}
          </div>
          <button
            onClick={onClose}
            style={{ color: 'var(--text-muted)', background: 'none', border: 'none', cursor: 'pointer' }}
            aria-label="Close navigation"
          >
            <X size={20} />
          </button>
        </div>

        <nav style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '4px', overflowY: 'auto' }}>
          <div
            style={{
              fontSize: '11px',
              fontWeight: 600,
              color: 'var(--text-dim)',
              textTransform: 'uppercase',
              padding: '0 10px 8px 10px',
              letterSpacing: '0.05em',
            }}
          >
            {isAdminView ? 'Admin Controls' : 'Navigation'}
          </div>

          {isAdminView ? (
            <>
              {adminNavItems.map((item) => {
                const isActive = adminTab === item.id;
                const Icon = item.icon;

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      if (onAdminTabChange) {
                        onAdminTabChange(item.id);
                      } else {
                        onNavigate(`admin:${item.id}`);
                      }
                      onClose();
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                      padding: '11px 12px',
                      borderRadius: 'var(--radius-md)',
                      fontSize: '14px',
                      fontWeight: isActive ? 600 : 500,
                      color: isActive ? '#ffffff' : 'var(--text-muted)',
                      backgroundColor: isActive ? 'var(--primary-600)' : 'transparent',
                      textAlign: 'left',
                      border: 'none',
                      cursor: 'pointer',
                      width: '100%',
                    }}
                  >
                    <Icon size={18} />
                    <span>{item.label}</span>
                  </button>
                );
              })}

              <div
                style={{
                  fontSize: '11px',
                  fontWeight: 600,
                  color: 'var(--text-dim)',
                  textTransform: 'uppercase',
                  padding: '16px 10px 8px 10px',
                  letterSpacing: '0.05em',
                }}
              >
                Portals
              </div>

              <button
                type="button"
                onClick={() => {
                  onNavigate('dashboard');
                  onClose();
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  padding: '11px 12px',
                  borderRadius: 'var(--radius-md)',
                  fontSize: '14px',
                  fontWeight: 500,
                  color: 'var(--text-muted)',
                  backgroundColor: 'transparent',
                  textAlign: 'left',
                  border: '1px dashed var(--border-subtle)',
                  cursor: 'pointer',
                  width: '100%',
                }}
              >
                <ArrowLeftRight size={18} />
                <span>User Portal</span>
              </button>
            </>
          ) : (
            userNavItems.map((item) => {
              const isActive = currentPage === item.id;
              const Icon = item.icon;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onNavigate(item.id);
                    onClose();
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    padding: '11px 12px',
                    borderRadius: 'var(--radius-md)',
                    fontSize: '14px',
                    fontWeight: isActive ? 600 : 500,
                    color: isActive ? '#ffffff' : 'var(--text-muted)',
                    backgroundColor: isActive ? 'var(--primary-600)' : 'transparent',
                    textAlign: 'left',
                    border: 'none',
                    cursor: 'pointer',
                    width: '100%',
                  }}
                >
                  <Icon size={18} />
                  <span>{item.label}</span>
                </button>
              );
            })
          )}
        </nav>

        <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '14px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <button
            type="button"
            onClick={toggleTheme}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '10px 12px',
              borderRadius: 'var(--radius-md)',
              fontSize: '13px',
              color: 'var(--text-muted)',
              backgroundColor: 'var(--bg-card)',
              border: '1px solid var(--border-subtle)',
              cursor: 'pointer',
              width: '100%',
            }}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              {theme === 'dark' ? <Moon size={16} /> : <Sun size={16} />}
              <span>{theme === 'dark' ? 'Dark Mode' : 'Light Mode'}</span>
            </span>
            <span style={{ fontSize: '11px', color: 'var(--text-dim)' }}>Switch</span>
          </button>

          <button
            type="button"
            onClick={() => {
              logout();
              onClose();
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              padding: '10px 12px',
              borderRadius: 'var(--radius-md)',
              color: 'var(--expense-color)',
              fontSize: '14px',
              fontWeight: 600,
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              width: '100%',
            }}
          >
            <LogOut size={18} />
            <span>Log Out</span>
          </button>
        </div>
      </div>
    </div>
  );
};
