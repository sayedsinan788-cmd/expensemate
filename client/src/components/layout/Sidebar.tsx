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
  LogOut,
  Sun,
  Moon,
  Users,
  Tags,
  Sparkles,
  Activity,
  MessageSquarePlus,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { Logo } from '../common/Logo';

export interface SidebarProps {
  currentPage: string;
  onNavigate: (page: string) => void;
  onOpenAddModal: () => void;
  adminTab?: string;
  onAdminTabChange?: (tab: string) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentPage,
  onNavigate,
  adminTab = 'overview',
  onAdminTabChange,
}) => {
  const { user, isAdmin, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const isAdminView = currentPage === 'admin';

  // Admin Portal primary navigation: simplified and focused on administrative functions
  const adminNavItems = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'users', label: 'User Management', icon: Users },
    { id: 'categories', label: 'Categories', icon: Tags },
    { id: 'feedback', label: 'Feedback Monitoring', icon: MessageSquarePlus },
    { id: 'ai', label: 'AI Configuration', icon: Sparkles },
    { id: 'system', label: 'System Health', icon: Activity },
    { id: 'audit', label: 'Security & Audit Logs', icon: ShieldCheck },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  // User App primary navigation: personal financial tracking
  const userNavItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'transactions', label: 'Transactions', icon: ArrowLeftRight },
    { id: 'detected-expenses', label: 'Detected Expenses', icon: ScanLine },
    { id: 'budgets', label: 'Budgets', icon: PieChart },
    { id: 'savings-goals', label: 'Savings Goals', icon: Target },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    { id: 'ai-assistant', label: 'AI Assistant', icon: Bot, isAi: true },
  ];

  const userSecondaryNavItems = [
    { id: 'feedback', label: 'Feedback', icon: MessageSquarePlus },
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <aside
      style={{
        width: '260px',
        height: '100vh',
        backgroundColor: 'var(--bg-sidebar)',
        borderRight: '1px solid var(--border-subtle)',
        display: 'flex',
        flexDirection: 'column',
        position: 'fixed',
        left: 0,
        top: 0,
        zIndex: 40,
        padding: '24px 16px',
      }}
    >
      {/* Brand Header */}
      <div
        style={{
          padding: '0 8px 18px 8px',
          borderBottom: '1px solid var(--border-subtle)',
          marginBottom: '16px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
          <Logo
            size="md"
            onClick={() => onNavigate(isAdminView ? 'admin' : 'dashboard')}
          />
          {isAdminView && (
            <span
              style={{
                fontSize: '10px',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                padding: '3px 8px',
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
      </div>

      {/* Navigation */}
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
          {isAdminView ? 'Admin Controls' : 'Menu'}
        </div>

        {isAdminView ? (
          // Admin Mode: strictly the allowed admin navigation items
          adminNavItems.map((item) => {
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
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  padding: '10px 12px',
                  borderRadius: 'var(--radius-md)',
                  fontSize: '14px',
                  fontWeight: isActive ? 600 : 500,
                  color: isActive ? '#ffffff' : 'var(--text-muted)',
                  backgroundColor: isActive ? 'var(--primary-600)' : 'transparent',
                  transition: 'all var(--transition-fast)',
                  textAlign: 'left',
                  border: 'none',
                  cursor: 'pointer',
                  width: '100%',
                }}
                onMouseEnter={(e) => {
                  if (!isActive) e.currentTarget.style.backgroundColor = 'var(--bg-card-hover)';
                }}
                onMouseLeave={(e) => {
                  if (!isActive) e.currentTarget.style.backgroundColor = 'transparent';
                }}
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </button>
            );
          })
        ) : (
          // User Mode: regular personal finance items
          <>
            {userNavItems.map((item) => {
              const isActive = currentPage === item.id;
              const Icon = item.icon;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 12px',
                    borderRadius: 'var(--radius-md)',
                    fontSize: '14px',
                    fontWeight: isActive ? 600 : 500,
                    color: isActive
                      ? '#ffffff'
                      : item.isAi
                      ? 'var(--ai-primary)'
                      : 'var(--text-muted)',
                    backgroundColor: isActive
                      ? item.isAi
                        ? 'var(--ai-primary)'
                        : 'var(--primary-600)'
                      : 'transparent',
                    transition: 'all var(--transition-fast)',
                    textAlign: 'left',
                    border: 'none',
                    cursor: 'pointer',
                    width: '100%',
                  }}
                  onMouseEnter={(e) => {
                    if (!isActive) e.currentTarget.style.backgroundColor = 'var(--bg-card-hover)';
                  }}
                  onMouseLeave={(e) => {
                    if (!isActive) e.currentTarget.style.backgroundColor = 'transparent';
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <Icon size={18} />
                    <span>{item.label}</span>
                  </div>
                  {item.isAi && !isActive && (
                    <span
                      style={{
                        fontSize: '10px',
                        fontWeight: 700,
                        padding: '2px 6px',
                        borderRadius: 'var(--radius-full)',
                        backgroundColor: 'var(--ai-bg)',
                        color: 'var(--ai-primary)',
                        border: '1px solid var(--ai-border)',
                      }}
                    >
                      AI
                    </span>
                  )}
                </button>
              );
            })}

            <div
              style={{
                fontSize: '11px',
                fontWeight: 600,
                color: 'var(--text-dim)',
                textTransform: 'uppercase',
                padding: '18px 10px 8px 10px',
                letterSpacing: '0.05em',
              }}
            >
              Preferences
            </div>

            {userSecondaryNavItems.map((item) => {
              const isActive = currentPage === item.id;
              const Icon = item.icon;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    padding: '10px 12px',
                    borderRadius: 'var(--radius-md)',
                    fontSize: '14px',
                    fontWeight: isActive ? 600 : 500,
                    color: isActive ? '#ffffff' : 'var(--text-muted)',
                    backgroundColor: isActive ? 'var(--primary-600)' : 'transparent',
                    transition: 'all var(--transition-fast)',
                    textAlign: 'left',
                    border: 'none',
                    cursor: 'pointer',
                    width: '100%',
                  }}
                  onMouseEnter={(e) => {
                    if (!isActive) e.currentTarget.style.backgroundColor = 'var(--bg-card-hover)';
                  }}
                  onMouseLeave={(e) => {
                    if (!isActive) e.currentTarget.style.backgroundColor = 'transparent';
                  }}
                >
                  <Icon size={18} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </>
        )}

        {/* Portal Switcher for Administrators */}
        {isAdmin && (
          <>
            <div
              style={{
                fontSize: '11px',
                fontWeight: 600,
                color: 'var(--text-dim)',
                textTransform: 'uppercase',
                padding: '18px 10px 8px 10px',
                letterSpacing: '0.05em',
              }}
            >
              Portals
            </div>

            {isAdminView ? (
              <button
                type="button"
                onClick={() => onNavigate('dashboard')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  padding: '10px 12px',
                  borderRadius: 'var(--radius-md)',
                  fontSize: '14px',
                  fontWeight: 500,
                  color: 'var(--text-muted)',
                  backgroundColor: 'transparent',
                  transition: 'all var(--transition-fast)',
                  textAlign: 'left',
                  border: '1px dashed var(--border-subtle)',
                  cursor: 'pointer',
                  width: '100%',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = 'var(--bg-card-hover)';
                  e.currentTarget.style.color = 'var(--text-main)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = 'transparent';
                  e.currentTarget.style.color = 'var(--text-muted)';
                }}
              >
                <ArrowLeftRight size={18} />
                <span>User Portal</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onNavigate('admin')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  padding: '10px 12px',
                  borderRadius: 'var(--radius-md)',
                  fontSize: '14px',
                  fontWeight: 600,
                  color: 'var(--income-color)',
                  backgroundColor: 'rgba(16, 185, 129, 0.08)',
                  border: '1px solid rgba(16, 185, 129, 0.25)',
                  transition: 'all var(--transition-fast)',
                  textAlign: 'left',
                  cursor: 'pointer',
                  width: '100%',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = 'rgba(16, 185, 129, 0.16)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = 'rgba(16, 185, 129, 0.08)';
                }}
              >
                <ShieldCheck size={18} />
                <span>Admin Portal</span>
              </button>
            )}
          </>
        )}
      </nav>

      {/* Footer Controls: Theme Toggle & User Info */}
      <div
        style={{
          borderTop: '1px solid var(--border-subtle)',
          paddingTop: '16px',
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
        }}
      >
        <button
          type="button"
          onClick={toggleTheme}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '8px 12px',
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

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '8px',
            borderRadius: 'var(--radius-md)',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              overflow: 'hidden',
              cursor: isAdminView ? 'default' : 'pointer',
            }}
            onClick={() => {
              if (!isAdminView) onNavigate('profile');
            }}
          >
            <div
              style={{
                width: '34px',
                height: '34px',
                borderRadius: '50%',
                backgroundColor: 'rgba(16, 185, 129, 0.15)',
                color: 'var(--income-color)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 700,
                fontSize: '14px',
                flexShrink: 0,
              }}
            >
              {user?.name ? user.name[0].toUpperCase() : 'U'}
            </div>
            <div style={{ overflow: 'hidden' }}>
              <div
                style={{
                  fontSize: '13px',
                  fontWeight: 600,
                  color: 'var(--text-main)',
                  whiteSpace: 'nowrap',
                  textOverflow: 'ellipsis',
                  overflow: 'hidden',
                }}
              >
                {user?.name || 'User'}
              </div>
              <div
                style={{
                  fontSize: '11px',
                  color: 'var(--text-dim)',
                  whiteSpace: 'nowrap',
                  textOverflow: 'ellipsis',
                  overflow: 'hidden',
                }}
              >
                {isAdminView ? 'Administrator' : user?.email}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={logout}
            style={{
              color: 'var(--text-dim)',
              padding: '6px',
              borderRadius: 'var(--radius-sm)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
            }}
            title="Log Out"
            aria-label="Log out"
          >
            <LogOut size={16} />
          </button>
        </div>
      </div>
    </aside>
  );
};
