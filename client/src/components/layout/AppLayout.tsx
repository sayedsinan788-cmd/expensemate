import React, { useState } from 'react';
import { Sidebar } from './Sidebar';
import { Navbar } from './Navbar';
import { MobileNav } from './MobileNav';
import { SyncBanner } from './SyncBanner';
import { BottomNav } from './BottomNav';

export interface AppLayoutProps {
  currentPage: string;
  onNavigate: (page: string) => void;
  onOpenAddModal: () => void;
  adminTab?: string;
  onAdminTabChange?: (tab: string) => void;
  children: React.ReactNode;
}

export const AppLayout: React.FC<AppLayoutProps> = ({
  currentPage,
  onNavigate,
  onOpenAddModal,
  adminTab,
  onAdminTabChange,
  children,
}) => {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  return (
    <div style={{ display: 'flex', minHeight: '100vh', backgroundColor: 'var(--bg-app)' }}>
      {/* Desktop Sidebar */}
      <div className="desktop-sidebar-container">
        <Sidebar
          currentPage={currentPage}
          onNavigate={onNavigate}
          onOpenAddModal={onOpenAddModal}
          adminTab={adminTab}
          onAdminTabChange={onAdminTabChange}
        />
      </div>

      {/* Mobile Drawer */}
      <MobileNav
        isOpen={mobileNavOpen}
        onClose={() => setMobileNavOpen(false)}
        currentPage={currentPage}
        onNavigate={onNavigate}
        adminTab={adminTab}
        onAdminTabChange={onAdminTabChange}
      />

      {/* Mobile Bottom Navigation */}
      <BottomNav
        currentPage={currentPage}
        onNavigate={onNavigate}
        onOpenAddModal={onOpenAddModal}
        onOpenMore={() => setMobileNavOpen(true)}
      />

      {/* Main Content Area */}
      <div
        className="main-content-wrapper"
        style={{
          flex: 1,
          marginLeft: '260px',
          display: 'flex',
          flexDirection: 'column',
          minWidth: 0,
        }}
      >
        <Navbar
          currentPage={currentPage}
          onOpenMobileMenu={() => setMobileNavOpen(true)}
          onOpenAddModal={onOpenAddModal}
          onNavigate={onNavigate}
          adminTab={adminTab}
        />

        <main className="app-main" style={{ flex: 1, padding: '28px', maxWidth: '1440px', width: '100%', margin: '0 auto' }}>
          <SyncBanner onNavigate={onNavigate} />
          {children}
        </main>
      </div>

      {/* Responsive media styles */}
      <style>{`
        .bottom-nav-container { display: none !important; }

        @media (max-width: 900px) {
          .desktop-sidebar-container {
            display: none !important;
          }
          .main-content-wrapper {
            margin-left: 0 !important;
            max-width: 100vw !important;
            overflow-x: hidden !important;
          }
          .mobile-only-btn {
            display: inline-flex !important;
          }
          .desktop-ai-btn {
            display: none !important;
          }
          .app-main {
            padding: 12px 14px !important;
            padding-bottom: calc(96px + env(safe-area-inset-bottom, 16px)) !important;
            max-width: 100vw !important;
            box-sizing: border-box !important;
            overflow-x: hidden !important;
          }
          .bottom-nav-container {
            display: block !important;
          }
        }
      `}</style>
    </div>
  );
};

