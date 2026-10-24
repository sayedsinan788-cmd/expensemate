import React, { useState } from 'react';
import { LegalModal } from '../components/common/LegalModal';
import {
  ArrowRight,
  BarChart3,
  CreditCard,
  Lock,
  Menu,
  PieChart,
  Shield,
  Sparkles,
  Target,
  TrendingUp,
  X,
} from 'lucide-react';

export interface LandingPageProps {
  onGetStarted: () => void;
  onLogin: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  onGetStarted,
  onLogin,
}) => {
  const [legalModal, setLegalModal] = useState<'terms' | 'privacy' | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="lp-root">
      {/* ── Navigation ── */}
      <header className="lp-nav">
        <div className="lp-nav-inner">
          {/* Logo lockup */}
          <div className="lp-logo" onClick={onGetStarted} role="button" tabIndex={0} onKeyDown={e => e.key === 'Enter' && onGetStarted()}>
            <div className="lp-logo-icon" aria-hidden="true">
              <svg width="26" height="26" viewBox="0 0 40 40" fill="none">
                <rect width="40" height="40" rx="10" fill="#10b981" />
                <rect x="7" y="14" width="6" height="3" rx="1.5" fill="white" />
                <rect x="7" y="20" width="6" height="3" rx="1.5" fill="white" />
                <rect x="7" y="26" width="6" height="3" rx="1.5" fill="white" />
                <rect x="17" y="10" width="16" height="3" rx="1.5" fill="white" opacity="0.7" />
                <rect x="17" y="17" width="12" height="3" rx="1.5" fill="white" />
                <rect x="17" y="24" width="14" height="3" rx="1.5" fill="white" opacity="0.7" />
              </svg>
            </div>
            <div className="lp-logo-text">
              <span className="lp-brand-name">Expense<span className="lp-brand-accent">Mate</span></span>
              <span className="lp-brand-tagline">TRACK · PLAN · SAVE · GROW</span>
            </div>
          </div>

          {/* Desktop nav actions */}
          <div className="lp-nav-actions">
            <button type="button" className="lp-nav-link" onClick={onLogin}>
              Sign In
            </button>
            <button type="button" className="lp-btn-primary lp-btn-sm" onClick={onGetStarted}>
              Get Started
            </button>
          </div>

          {/* Mobile hamburger */}
          <button
            type="button"
            className="lp-hamburger"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(v => !v)}
          >
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>

        {/* Mobile menu */}
        {menuOpen && (
          <div className="lp-mobile-menu">
            <button type="button" onClick={() => { onLogin(); setMenuOpen(false); }}>Sign In</button>
            <button type="button" className="lp-btn-primary" onClick={() => { onGetStarted(); setMenuOpen(false); }}>Get Started</button>
          </div>
        )}
      </header>

      {/* ── Hero ── */}
      <main className="lp-main">
        <section className="lp-hero" aria-labelledby="lp-hero-title">
          {/* Badge */}
          <div className="lp-badge">
            <Sparkles size={13} aria-hidden="true" />
            <span>Smart Personal Finance &amp; AI Budgeting</span>
          </div>

          {/* Headline */}
          <h1 id="lp-hero-title" className="lp-headline">
            Master your money with clarity,{' '}
            <span className="lp-headline-accent">confidence,</span>
            {' '}and intelligent insights.
          </h1>

          {/* Sub-description */}
          <p className="lp-description">
            Record income and expenses effortlessly, organize spending by categories,
            set achievable budgets, and get general financial guidance with our isolated
            AI Assistant.
          </p>

          {/* Feature icons */}
          <div className="lp-features" role="list">
            <div className="lp-feature" role="listitem">
              <div className="lp-feature-icon lp-feature-icon--green" aria-hidden="true">
                <CreditCard size={22} />
              </div>
              <span className="lp-feature-label">Track</span>
              <span className="lp-feature-sub">Income &amp; Expenses</span>
            </div>
            <div className="lp-feature" role="listitem">
              <div className="lp-feature-icon lp-feature-icon--blue" aria-hidden="true">
                <PieChart size={22} />
              </div>
              <span className="lp-feature-label">Plan</span>
              <span className="lp-feature-sub">Set Budgets</span>
            </div>
            <div className="lp-feature" role="listitem">
              <div className="lp-feature-icon lp-feature-icon--orange" aria-hidden="true">
                <Target size={22} />
              </div>
              <span className="lp-feature-label">Save</span>
              <span className="lp-feature-sub">Achieve Goals</span>
            </div>
            <div className="lp-feature" role="listitem">
              <div className="lp-feature-icon lp-feature-icon--purple" aria-hidden="true">
                <BarChart3 size={22} />
              </div>
              <span className="lp-feature-label">Grow</span>
              <span className="lp-feature-sub">Better Decisions</span>
            </div>
          </div>

          {/* Phone Mockup / Dashboard Preview */}
          <div className="lp-phone-wrap" aria-label="Finance dashboard preview" role="img">
            {/* Floating feature icons behind phone */}
            <div className="lp-float-icon lp-float-icon--tl" aria-hidden="true">
              <CreditCard size={20} />
            </div>
            <div className="lp-float-icon lp-float-icon--bl" aria-hidden="true">
              <PieChart size={20} />
            </div>
            <div className="lp-float-icon lp-float-icon--tr" aria-hidden="true">
              <Target size={20} />
            </div>
            <div className="lp-float-icon lp-float-icon--br" aria-hidden="true">
              <BarChart3 size={20} />
            </div>

            {/* Phone frame */}
            <div className="lp-phone">
              <div className="lp-phone-notch" aria-hidden="true" />
              <div className="lp-phone-screen">
                {/* App header bar */}
                <div className="lp-app-bar">
                  <div className="lp-app-logo-mini" aria-hidden="true">
                    <svg width="14" height="14" viewBox="0 0 40 40" fill="none">
                      <rect width="40" height="40" rx="8" fill="#10b981" />
                      <rect x="7" y="14" width="5" height="3" rx="1" fill="white" />
                      <rect x="7" y="20" width="5" height="3" rx="1" fill="white" />
                      <rect x="15" y="11" width="13" height="3" rx="1" fill="white" opacity="0.7" />
                      <rect x="15" y="18" width="10" height="3" rx="1" fill="white" />
                    </svg>
                    <span>ExpenseMate</span>
                  </div>
                </div>

                {/* Balance section */}
                <div className="lp-balance-section">
                  <div className="lp-balance-row">
                    <span className="lp-balance-label">Total Balance</span>
                    <span className="lp-balance-period">This Month ↓</span>
                  </div>
                  <div className="lp-balance-row lp-balance-row--main">
                    <span className="lp-balance-amount">₹ 24,820</span>
                    <span className="lp-balance-trend">↑ 12.5%</span>
                  </div>
                  {/* Sparkline */}
                  <svg className="lp-sparkline" viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true">
                    <polyline
                      points="0,24 15,20 30,22 45,15 60,12 75,8 90,5 100,3"
                      fill="none"
                      stroke="#10b981"
                      strokeWidth="2"
                      strokeLinejoin="round"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>

                {/* Income / Expenses cards */}
                <div className="lp-stat-row">
                  <div className="lp-stat-card">
                    <div className="lp-stat-badge lp-stat-badge--income" aria-hidden="true">↑</div>
                    <div>
                      <span className="lp-stat-name">Income</span>
                      <span className="lp-stat-value">₹ 45,000</span>
                    </div>
                  </div>
                  <div className="lp-stat-card">
                    <div className="lp-stat-badge lp-stat-badge--expense" aria-hidden="true">↓</div>
                    <div>
                      <span className="lp-stat-name">Expenses</span>
                      <span className="lp-stat-value">₹ 18,230</span>
                    </div>
                  </div>
                </div>

                {/* Spending overview */}
                <div className="lp-spending">
                  <span className="lp-spending-title">Spending Overview</span>
                  <div className="lp-spending-content">
                    {/* Donut chart */}
                    <div className="lp-donut" aria-hidden="true">
                      <svg viewBox="0 0 36 36" className="lp-donut-svg">
                        <circle cx="18" cy="18" r="14" fill="none" stroke="#f97316" strokeWidth="4" strokeDasharray="31 57" strokeDashoffset="0" />
                        <circle cx="18" cy="18" r="14" fill="none" stroke="#3b82f6" strokeWidth="4" strokeDasharray="18 70" strokeDashoffset="-31" />
                        <circle cx="18" cy="18" r="14" fill="none" stroke="#a855f7" strokeWidth="4" strokeDasharray="14 74" strokeDashoffset="-49" />
                        <circle cx="18" cy="18" r="14" fill="none" stroke="#10b981" strokeWidth="4" strokeDasharray="14 74" strokeDashoffset="-63" />
                        <circle cx="18" cy="18" r="14" fill="none" stroke="#6b7280" strokeWidth="4" strokeDasharray="11 77" strokeDashoffset="-77" />
                        <circle cx="18" cy="18" r="14" fill="none" stroke="#1e293b" strokeWidth="0.5" />
                      </svg>
                    </div>
                    {/* Legend */}
                    <div className="lp-legend" aria-label="Spending categories">
                      <div className="lp-legend-item"><span className="lp-legend-dot" style={{background:'#f97316'}} />Food <span>35%</span></div>
                      <div className="lp-legend-item"><span className="lp-legend-dot" style={{background:'#3b82f6'}} />Transport <span>20%</span></div>
                      <div className="lp-legend-item"><span className="lp-legend-dot" style={{background:'#a855f7'}} />Shopping <span>15%</span></div>
                      <div className="lp-legend-item"><span className="lp-legend-dot" style={{background:'#10b981'}} />Bills <span>15%</span></div>
                      <div className="lp-legend-item"><span className="lp-legend-dot" style={{background:'#6b7280'}} />Others <span>15%</span></div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Green wave decoration */}
            <div className="lp-wave" aria-hidden="true" />
          </div>

          {/* CTA Buttons */}
          <div className="lp-cta">
            <button
              type="button"
              id="lp-get-started-btn"
              className="lp-btn-primary lp-btn-lg"
              onClick={onGetStarted}
            >
              <ArrowRight size={18} aria-hidden="true" />
              Get Started
            </button>
            <button
              type="button"
              id="lp-sign-in-btn"
              className="lp-btn-secondary lp-btn-lg"
              onClick={onLogin}
            >
              Sign In
            </button>
          </div>
        </section>
      </main>

      {/* ── Footer ── */}
      <footer className="lp-footer">
        <div className="lp-footer-links">
          <button type="button" onClick={() => setLegalModal('terms')}>Terms of Service</button>
          <button type="button" onClick={() => setLegalModal('privacy')}>Privacy &amp; Security Policy</button>
        </div>
        <div className="lp-footer-copy">
          <Lock size={11} aria-hidden="true" />
          <span>ExpenseMate — Personal Finance Management System</span>
          <Shield size={11} aria-hidden="true" />
          <span>Encrypted &amp; Secure</span>
        </div>
      </footer>

      {legalModal && (
        <LegalModal
          isOpen={true}
          type={legalModal}
          onClose={() => setLegalModal(null)}
        />
      )}
    </div>
  );
};

export default LandingPage;
