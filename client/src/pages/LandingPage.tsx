import React, { useState } from 'react';
import { Button } from '../components/common/Button';
import { Logo } from '../components/common/Logo';
import { LegalModal } from '../components/common/LegalModal';
import {
  TrendingUp,
  PieChart,
  Bot,
  ShieldCheck,
  ArrowRight,
  Sparkles,
  Lock,
  User,
  Shield,
  Smartphone,
  CheckCircle2,
} from 'lucide-react';

export interface LandingPageProps {
  onGetStarted: () => void;
  onLogin: () => void;
  onQuickDemoLogin: (role: 'user' | 'admin') => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  onGetStarted,
  onLogin,
  onQuickDemoLogin,
}) => {
  const [legalModal, setLegalModal] = useState<'terms' | 'privacy' | null>(null);

  return (
    <div
      style={{
        minHeight: '100vh',
        backgroundColor: 'var(--bg-app)',
        display: 'flex',
        flexDirection: 'column',
        overflowX: 'hidden',
        width: '100%',
      }}
    >
      {/* Top Navbar */}
      <header
        style={{
          height: '70px',
          borderBottom: '1px solid var(--border-subtle)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 20px',
          maxWidth: '1240px',
          margin: '0 auto',
          width: '100%',
          boxSizing: 'border-box',
        }}
      >
        <Logo size="md" showTagline={false} />

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Button
            variant="ghost"
            size="sm"
            onClick={onLogin}
            style={{ fontWeight: 600, color: 'var(--text-main)', padding: '8px 14px' }}
          >
            Sign In
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={onGetStarted}
            style={{ fontWeight: 600, padding: '8px 16px' }}
          >
            Start Free Today
          </Button>
        </div>
      </header>

      {/* Hero Section */}
      <main
        style={{
          flex: 1,
          maxWidth: '1100px',
          margin: '0 auto',
          padding: '40px 16px 48px 16px',
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          boxSizing: 'border-box',
        }}
      >
        {/* Pill Badge */}
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            padding: '6px 14px',
            borderRadius: 'var(--radius-full)',
            backgroundColor: 'rgba(16, 185, 129, 0.12)',
            border: '1px solid rgba(16, 185, 129, 0.25)',
            color: 'var(--income-color)',
            fontSize: '12.5px',
            fontWeight: 600,
            marginBottom: '18px',
            letterSpacing: '0.01em',
          }}
        >
          <Sparkles size={14} />
          <span>Smart Personal Finance & AI Budgeting</span>
        </div>

        {/* Main Headline */}
        <h1
          style={{
            fontSize: 'clamp(28px, 5.5vw, 54px)',
            fontWeight: 800,
            lineHeight: 1.16,
            maxWidth: '840px',
            marginBottom: '16px',
            letterSpacing: '-0.03em',
            color: 'var(--text-main)',
          }}
        >
          Master your money with clarity, confidence, and intelligent insights.
        </h1>

        <p
          style={{
            fontSize: 'clamp(15px, 2vw, 17.5px)',
            color: 'var(--text-muted)',
            maxWidth: '640px',
            lineHeight: 1.6,
            marginBottom: '28px',
          }}
        >
          Record income and expenses effortlessly, organize spending by category, set achievable monthly budgets, and get guidance with our private, isolated AI Financial Assistant.
        </p>

        {/* Primary Call to Actions */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '12px',
            justifyContent: 'center',
            alignItems: 'center',
            marginBottom: '28px',
            width: '100%',
            maxWidth: '440px',
          }}
        >
          <Button
            variant="primary"
            size="lg"
            icon={<ArrowRight size={18} />}
            onClick={onGetStarted}
            style={{ flex: '1 1 180px', minHeight: '48px', fontWeight: 700 }}
          >
            Start Free Today
          </Button>
          <Button
            variant="secondary"
            size="lg"
            onClick={onLogin}
            style={{ flex: '1 1 140px', minHeight: '48px' }}
          >
            Sign In
          </Button>
        </div>

        {/* Fast Instant Demo Card */}
        <div
          className="glass-panel"
          style={{
            width: '100%',
            maxWidth: '540px',
            padding: '16px 20px',
            borderRadius: 'var(--radius-lg)',
            marginBottom: '40px',
            backgroundColor: 'rgba(15, 23, 42, 0.65)',
            border: '1px solid var(--border-subtle)',
            boxSizing: 'border-box',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              fontSize: '11.5px',
              fontWeight: 700,
              color: 'var(--income-color)',
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
              marginBottom: '12px',
            }}
          >
            <Sparkles size={13} />
            <span>Instant Demo Logins • Synthetic Data Only</span>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: '10px',
            }}
          >
            <button
              type="button"
              onClick={() => onQuickDemoLogin('user')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                padding: '10px 14px',
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'rgba(255, 255, 255, 0.05)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-main)',
                cursor: 'pointer',
                textAlign: 'left',
                transition: 'all var(--transition-fast)',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = 'rgba(16, 185, 129, 0.12)';
                e.currentTarget.style.borderColor = 'rgba(16, 185, 129, 0.3)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.05)';
                e.currentTarget.style.borderColor = 'var(--border-subtle)';
              }}
            >
              <div
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: 'var(--radius-sm)',
                  backgroundColor: 'rgba(16, 185, 129, 0.2)',
                  color: 'var(--income-color)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <User size={16} />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <span style={{ fontSize: '13px', fontWeight: 600 }}>User Demo</span>
                <span style={{ fontSize: '11px', color: 'var(--text-dim)' }}>Personal finances</span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onQuickDemoLogin('admin')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                padding: '10px 14px',
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'rgba(255, 255, 255, 0.05)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-main)',
                cursor: 'pointer',
                textAlign: 'left',
                transition: 'all var(--transition-fast)',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = 'rgba(99, 102, 241, 0.12)';
                e.currentTarget.style.borderColor = 'rgba(99, 102, 241, 0.3)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.05)';
                e.currentTarget.style.borderColor = 'var(--border-subtle)';
              }}
            >
              <div
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: 'var(--radius-sm)',
                  backgroundColor: 'rgba(99, 102, 241, 0.2)',
                  color: 'var(--ai-primary)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <ShieldCheck size={16} />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <span style={{ fontSize: '13px', fontWeight: 600 }}>Admin Portal</span>
                <span style={{ fontSize: '11px', color: 'var(--text-dim)' }}>System oversight</span>
              </div>
            </button>
          </div>
        </div>

        {/* Feature Grid */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
            gap: '18px',
            width: '100%',
            textAlign: 'left',
            boxSizing: 'border-box',
          }}
        >
          <div className="glass-panel" style={{ padding: '24px' }}>
            <div
              style={{
                width: '40px',
                height: '40px',
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'rgba(16, 185, 129, 0.15)',
                color: 'var(--income-color)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '14px',
              }}
            >
              <TrendingUp size={20} />
            </div>
            <h3 style={{ fontSize: '16.5px', fontWeight: 700, marginBottom: '6px' }}>
              Dynamic Cashflow Analytics
            </h3>
            <p style={{ fontSize: '13.5px', color: 'var(--text-muted)', lineHeight: 1.55 }}>
              Track income, expenses, and net savings across customizable categories with interactive monthly trend visualizations.
            </p>
          </div>

          <div className="glass-panel" style={{ padding: '24px' }}>
            <div
              style={{
                width: '40px',
                height: '40px',
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'rgba(99, 102, 241, 0.15)',
                color: 'var(--ai-primary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '14px',
              }}
            >
              <Bot size={20} />
            </div>
            <h3 style={{ fontSize: '16.5px', fontWeight: 700, marginBottom: '6px' }}>
              Isolated AI Assistant
            </h3>
            <p style={{ fontSize: '13.5px', color: 'var(--text-muted)', lineHeight: 1.55 }}>
              Receive general financial principles (e.g. 50/30/20 budgeting) in an isolated sandbox that never accesses your personal transactions.
            </p>
          </div>

          <div className="glass-panel" style={{ padding: '24px' }}>
            <div
              style={{
                width: '40px',
                height: '40px',
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'rgba(6, 182, 212, 0.15)',
                color: '#06b6d4',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '14px',
              }}
            >
              <PieChart size={20} />
            </div>
            <h3 style={{ fontSize: '16.5px', fontWeight: 700, marginBottom: '6px' }}>
              Budgets & Goal Milestones
            </h3>
            <p style={{ fontSize: '13.5px', color: 'var(--text-muted)', lineHeight: 1.55 }}>
              Set category spending limits with automatic threshold alerts and track targets for emergency funds, tech gear, or travel.
            </p>
          </div>
        </div>

        {/* Security & Privacy Banner */}
        <div
          style={{
            marginTop: '32px',
            padding: '14px 20px',
            borderRadius: 'var(--radius-md)',
            backgroundColor: 'rgba(255, 255, 255, 0.03)',
            border: '1px solid var(--border-subtle)',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '20px',
            width: '100%',
            boxSizing: 'border-box',
            fontSize: '12.5px',
            color: 'var(--text-dim)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Lock size={14} style={{ color: 'var(--income-color)' }} />
            <span>Encrypted Passwords & JWT Sessions</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Smartphone size={14} style={{ color: 'var(--income-color)' }} />
            <span>On-Device SMS Detection Parsing</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Shield size={14} style={{ color: 'var(--income-color)' }} />
            <span>No Bank Credentials Required</span>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer
        style={{
          borderTop: '1px solid var(--border-subtle)',
          padding: '20px 24px',
          textAlign: 'center',
          color: 'var(--text-dim)',
          fontSize: '12.5px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '10px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap', justifyContent: 'center' }}>
          <button
            type="button"
            onClick={() => setLegalModal('terms')}
            style={{ color: 'var(--text-muted)', textDecoration: 'underline', cursor: 'pointer', fontSize: '12.5px' }}
          >
            Terms of Service
          </button>
          <span>•</span>
          <button
            type="button"
            onClick={() => setLegalModal('privacy')}
            style={{ color: 'var(--text-muted)', textDecoration: 'underline', cursor: 'pointer', fontSize: '12.5px' }}
          >
            Privacy & Security Policy
          </button>
        </div>
        <div>ExpenseMate — Personal Finance Management System. Take control of your money with confidence.</div>
      </footer>

      {/* Terms & Privacy Modal */}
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
