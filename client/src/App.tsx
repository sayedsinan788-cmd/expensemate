import React, { useEffect, useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SyncProvider, useSync } from './context/SyncContext';
import { ThemeProvider } from './context/ThemeContext';
import { LandingPage } from './pages/LandingPage';
import { AuthPage } from './pages/auth/AuthPage';
import { DashboardPage } from './pages/dashboard/DashboardPage';
import { TransactionsPage } from './pages/transactions/TransactionsPage';
import { BudgetsPage } from './pages/budgets/BudgetsPage';
import { SavingsGoalsPage } from './pages/savings-goals/SavingsGoalsPage';
import { AnalyticsPage } from './pages/analytics/AnalyticsPage';
import { AIAssistantPage } from './pages/ai-assistant/AIAssistantPage';
import { DetectedExpensesPage } from './pages/detected-expenses/DetectedExpensesPage';
import { ProfilePage } from './pages/profile/ProfilePage';
import { SettingsPage } from './pages/settings/SettingsPage';
import { FeedbackPage } from './pages/feedback/FeedbackPage';
import { AdminPage, type AdminTab } from './pages/admin/AdminPage';
import { AppLayout } from './components/layout/AppLayout';
import { TransactionModal } from './pages/transactions/TransactionModal';

function AppContent() {
  const { user, isAuthenticated, loading } = useAuth();
  const { dataVersion } = useSync();
  const [currentPage, setCurrentPage] = useState<string>('dashboard');
  const [adminTab, setAdminTab] = useState<AdminTab>('overview');
  const [showAuth, setShowAuth] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      return params.has('reset_token');
    }
    return false;
  });
  const [authMode, setAuthMode] = useState<'login' | 'register' | 'forgot-password' | 'reset-password'>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.has('reset_token')) return 'reset-password';
    }
    return 'login';
  });
  const [initialResetToken, setInitialResetToken] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      return params.get('reset_token') || '';
    }
    return '';
  });
  const [isQuickAddOpen, setIsQuickAddOpen] = useState<boolean>(false);
  const [refreshTrigger, setRefreshTrigger] = useState<number>(0);
  const prevUserIdRef = React.useRef<number | null>(null);

  // Clear query string once handled
  const handleClearResetToken = () => {
    setInitialResetToken('');
    if (typeof window !== 'undefined' && window.history.replaceState) {
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  };

  // Automatically route authenticated users to the correct portal (Admin vs User Dashboard)
  useEffect(() => {
    if (user) {
      if (user.id !== prevUserIdRef.current) {
        prevUserIdRef.current = user.id;
        setShowAuth(false);
        if (user.role === 'admin') {
          setCurrentPage('admin');
        } else {
          setCurrentPage('dashboard');
        }
      }
    } else {
      prevUserIdRef.current = null;
    }
  }, [user]);

  // When a background sync uploads offline changes, remount the active page so
  // it refetches the authoritative server state.
  useEffect(() => {
    if (dataVersion > 0) {
      setRefreshTrigger((prev) => prev + 1);
    }
  }, [dataVersion]);

  if (loading) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: 'var(--bg-app)',
          color: 'var(--text-muted)',
          fontSize: '15px',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '14px' }}>
          <div
            style={{
              width: '40px',
              height: '40px',
              borderRadius: '50%',
              border: '3px solid var(--border-subtle)',
              borderTopColor: 'var(--income-color)',
              animation: 'spin 0.8s linear infinite',
            }}
          />
          <span>Starting ExpenseMate...</span>
        </div>
      </div>
    );
  }


  if (!isAuthenticated) {
    if (showAuth) {
      return (
        <AuthPage
          initialMode={authMode}
          resetToken={initialResetToken}
          onResetTokenConsumed={handleClearResetToken}
          onBackToLanding={() => {
            handleClearResetToken();
            setShowAuth(false);
          }}
        />
      );
    }
    return (
      <LandingPage
        onGetStarted={() => {
          setAuthMode('register');
          setShowAuth(true);
        }}
        onLogin={() => {
          setAuthMode('login');
          setShowAuth(true);
        }}
      />
    );
  }

  const handleNavigate = (page: string) => {
    if (page.startsWith('admin:')) {
      const tab = page.replace('admin:', '') as AdminTab;
      setAdminTab(tab);
      setCurrentPage('admin');
    } else if (page === 'admin') {
      setCurrentPage('admin');
    } else {
      setCurrentPage(page);
    }
  };

  // Render current authenticated page
  const renderCurrentPage = () => {
    switch (currentPage) {
      case 'dashboard':
        return (
          <DashboardPage
            key={refreshTrigger}
            onNavigate={handleNavigate}
            onOpenAddModal={() => setIsQuickAddOpen(true)}
          />
        );
      case 'transactions':
        return <TransactionsPage key={refreshTrigger} />;
      case 'detected-expenses':
        return <DetectedExpensesPage key={refreshTrigger} />;
      case 'budgets':
        return <BudgetsPage key={refreshTrigger} />;
      case 'savings-goals':
        return <SavingsGoalsPage key={refreshTrigger} />;
      case 'analytics':
        return <AnalyticsPage key={refreshTrigger} />;
      case 'ai-assistant':
        return <AIAssistantPage />;
      case 'profile':
        return <ProfilePage key={refreshTrigger} />;
      case 'settings':
        return <SettingsPage key={refreshTrigger} />;
      case 'feedback':
        return <FeedbackPage key={refreshTrigger} />;
      case 'admin':
        return <AdminPage key={refreshTrigger} activeTab={adminTab} onTabChange={setAdminTab} />;
      default:
        return (
          <DashboardPage
            key={refreshTrigger}
            onNavigate={handleNavigate}
            onOpenAddModal={() => setIsQuickAddOpen(true)}
          />
        );
    }
  };

  return (
    <AppLayout
      currentPage={currentPage}
      onNavigate={handleNavigate}
      onOpenAddModal={() => setIsQuickAddOpen(true)}
      adminTab={adminTab}
      onAdminTabChange={(tab) => setAdminTab(tab as AdminTab)}
    >
      {renderCurrentPage()}

      {/* Global Quick Add Transaction Modal */}
      <TransactionModal
        isOpen={isQuickAddOpen}
        onClose={() => setIsQuickAddOpen(false)}
        onSaved={() => setRefreshTrigger((prev) => prev + 1)}
        currency={user?.currency || '₹'}
      />
    </AppLayout>
  );
}

export function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <SyncProvider>
          <AppContent />
        </SyncProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
