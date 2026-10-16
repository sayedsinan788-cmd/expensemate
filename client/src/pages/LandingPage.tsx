import React from 'react';
import { Button } from '../components/common/Button';
import {
  Wallet,
  TrendingUp,
  PieChart,
  Bot,
  ShieldCheck,
  ArrowRight,
  Sparkles,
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
  return (
    <div style={{ minHeight: '100vh', backgroundColor: 'var(--bg-app)', display: 'flex', flexDirection: 'column' }}>
      {/* Top Navbar */}
      <header
        style={{
          height: '74px',
          borderBottom: '1px solid var(--border-subtle)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 32px',
          maxWidth: '1300px',
          margin: '0 auto',
          width: '100%',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div
            style={{
              width: '38px',
              height: '38px',
              borderRadius: 'var(--radius-md)',
              background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ffffff',
              boxShadow: '0 4px 14px rgba(16, 185, 129, 0.4)',
            }}
          >
            <Wallet size={20} />
          </div>
          <span style={{ fontSize: '20px', fontWeight: 800, color: 'var(--text-main)' }}>
            Expense<span style={{ color: 'var(--income-color)' }}>Mate</span>
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <Button variant="ghost" onClick={onLogin}>
            Sign In
          </Button>
          <Button variant="primary" onClick={onGetStarted}>
            Get Started
          </Button>
        </div>
      </header>

      {/* Hero Section */}
      <main style={{ flex: 1, maxWidth: '1200px', margin: '0 auto', padding: '60px 24px', width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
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
            fontSize: '13px',
            fontWeight: 600,
            marginBottom: '24px',
          }}
        >
          <Sparkles size={15} />
          <span>Smart Personal Finance & AI Budgeting</span>
        </div>

        {/* Main Headline */}
        <h1
          style={{
            fontSize: 'clamp(32px, 6vw, 62px)',
            fontWeight: 800,
            lineHeight: 1.15,
            maxWidth: '900px',
            marginBottom: '20px',
            letterSpacing: '-0.03em',
          }}
        >
          Master your money with clarity, confidence, and intelligent insights.
        </h1>

        <p
          style={{
            fontSize: 'clamp(16px, 2vw, 19px)',
            color: 'var(--text-muted)',
            maxWidth: '680px',
            lineHeight: 1.6,
            marginBottom: '36px',
          }}
        >
          Record income and expenses effortlessly, organize spending by categories, set achievable budgets, and explore general financial guidance with our isolated AI Assistant.
        </p>

        {/* Primary Call to Actions */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', justifyContent: 'center', marginBottom: '48px' }}>
          <Button
            variant="primary"
            size="lg"
            icon={<ArrowRight size={18} />}
            onClick={onGetStarted}
          >
            Start Free Today
          </Button>
          <Button
            variant="secondary"
            size="lg"
            onClick={() => onQuickDemoLogin('user')}
          >
            Instant Demo Login
          </Button>
          <Button
            variant="ghost"
            size="lg"
            onClick={() => onQuickDemoLogin('admin')}
            style={{ border: '1px dashed var(--border-medium)' }}
          >
            Admin Portal Demo
          </Button>
        </div>

        {/* Feature Grid */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: '24px',
            width: '100%',
            marginTop: '30px',
            textAlign: 'left',
          }}
        >
          <div className="glass-panel" style={{ padding: '28px' }}>
            <div
              style={{
                width: '44px',
                height: '44px',
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'rgba(16, 185, 129, 0.15)',
                color: 'var(--income-color)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '16px',
              }}
            >
              <TrendingUp size={22} />
            </div>
            <h3 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '8px' }}>
              Dynamic Cashflow Analytics
            </h3>
            <p style={{ fontSize: '14px', color: 'var(--text-muted)', lineHeight: 1.5 }}>
              Visualize monthly spending trends, income versus expenses, and category distributions with intuitive interactive charts.
            </p>
          </div>

          <div className="glass-panel" style={{ padding: '28px' }}>
            <div
              style={{
                width: '44px',
                height: '44px',
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'rgba(99, 102, 241, 0.15)',
                color: 'var(--ai-primary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '16px',
              }}
            >
              <Bot size={22} />
            </div>
            <h3 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '8px' }}>
              Isolated AI Assistant
            </h3>
            <p style={{ fontSize: '14px', color: 'var(--text-muted)', lineHeight: 1.5 }}>
              Get educational financial tips, budgeting principles (like 50/30/20), and savings strategies without exposing private bank details.
            </p>
          </div>

          <div className="glass-panel" style={{ padding: '28px' }}>
            <div
              style={{
                width: '44px',
                height: '44px',
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'rgba(6, 182, 212, 0.15)',
                color: '#06b6d4',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '16px',
              }}
            >
              <PieChart size={22} />
            </div>
            <h3 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '8px' }}>
              Budgets & Goal Tracking
            </h3>
            <p style={{ fontSize: '14px', color: 'var(--text-muted)', lineHeight: 1.5 }}>
              Set category limits with automated threshold alerts and track milestones toward life goals like laptops, certifications, and emergency funds.
            </p>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer
        style={{
          borderTop: '1px solid var(--border-subtle)',
          padding: '24px',
          textAlign: 'center',
          color: 'var(--text-dim)',
          fontSize: '13px',
        }}
      >
        ExpenseMate — Personal Finance Management System. Take control of your money.
      </footer>
    </div>
  );
};
