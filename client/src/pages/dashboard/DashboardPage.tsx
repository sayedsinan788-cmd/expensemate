import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import { DashboardSummary } from '../../types';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { ProgressBar } from '../../components/common/ProgressBar';
import { CategoryIcon } from '../../components/common/CategoryIcon';
import { DonutChart } from '../../components/charts/DonutChart';
import {
  TrendingUp,
  TrendingDown,
  Wallet,
  PiggyBank,
  Plus,
  ArrowRight,
  Calendar,
  Sparkles,
} from 'lucide-react';

export interface DashboardPageProps {
  onNavigate: (page: string) => void;
  onOpenAddModal: () => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  onNavigate,
  onOpenAddModal,
}) => {
  const { user } = useAuth();
  const currency = user?.currency || '₹';

  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    try {
      setLoading(true);
      const data = await api.dashboard.getSummary();
      setSummary(data);
    } catch (err) {
      console.error('Failed to load dashboard summary:', err);
    } finally {
      setLoading(false);
    }
  };

  const totals = summary?.totals;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
      {/* Top Banner & Quick Trigger */}
      <div
        className="glass-panel"
        style={{
          padding: '24px',
          background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.1) 0%, rgba(99, 102, 241, 0.08) 100%)',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '16px',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
            <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--income-color)' }}>
              Live Financial Pulse
            </span>
            <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: 'var(--income-color)' }} />
          </div>
          <h2 style={{ fontSize: '24px', fontWeight: 800, color: 'var(--text-main)' }}>
            Welcome back, {user?.name || 'User'}
          </h2>
          <p style={{ fontSize: '14px', color: 'var(--text-muted)', marginTop: '2px' }}>
            Here is your current financial standing based on your recorded entries.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '12px' }}>
          <Button
            variant="ai"
            icon={<Sparkles size={16} />}
            onClick={() => onNavigate('ai-assistant')}
          >
            Ask AI Assistant
          </Button>
          <Button
            variant="primary"
            icon={<Plus size={16} />}
            onClick={onOpenAddModal}
          >
            Record Entry
          </Button>
        </div>
      </div>

      {/* 4 Key Metric Cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
          gap: '20px',
        }}
      >
        {/* Net Balance */}
        <Card glow={totals && totals.monthBalance >= 0 ? 'income' : 'expense'}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-muted)' }}>
              Monthly Net Savings
            </span>
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'rgba(16, 185, 129, 0.15)',
                color: 'var(--income-color)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Wallet size={18} />
            </div>
          </div>
          <div style={{ marginTop: '14px' }}>
            <div style={{ fontSize: '26px', fontWeight: 800, color: totals && totals.monthBalance >= 0 ? 'var(--income-color)' : 'var(--expense-color)' }}>
              {currency}
              {totals ? totals.monthBalance.toLocaleString() : '0.00'}
            </div>
            <span style={{ fontSize: '12px', color: 'var(--text-dim)' }}>
              All-time balance: {currency}
              {totals ? totals.allTimeBalance.toLocaleString() : '0.00'}
            </span>
          </div>
        </Card>

        {/* Monthly Income */}
        <Card glow="income">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-muted)' }}>
              Monthly Income
            </span>
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'var(--income-bg)',
                color: 'var(--income-color)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <TrendingUp size={18} />
            </div>
          </div>
          <div style={{ marginTop: '14px' }}>
            <div style={{ fontSize: '26px', fontWeight: 800, color: 'var(--income-color)' }}>
              {currency}
              {totals ? totals.monthIncome.toLocaleString() : '0.00'}
            </div>
            <span style={{ fontSize: '12px', color: 'var(--text-dim)' }}>
              Total earned this month
            </span>
          </div>
        </Card>

        {/* Monthly Expenses */}
        <Card glow="expense">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-muted)' }}>
              Monthly Expenses
            </span>
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'var(--expense-bg)',
                color: 'var(--expense-color)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <TrendingDown size={18} />
            </div>
          </div>
          <div style={{ marginTop: '14px' }}>
            <div style={{ fontSize: '26px', fontWeight: 800, color: 'var(--expense-color)' }}>
              {currency}
              {totals ? totals.monthExpense.toLocaleString() : '0.00'}
            </div>
            <span style={{ fontSize: '12px', color: 'var(--text-dim)' }}>
              Total spent this month
            </span>
          </div>
        </Card>

        {/* Savings Rate */}
        <Card>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-muted)' }}>
              Savings Rate
            </span>
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'rgba(99, 102, 241, 0.15)',
                color: 'var(--ai-primary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <PiggyBank size={18} />
            </div>
          </div>
          <div style={{ marginTop: '14px' }}>
            <div style={{ fontSize: '26px', fontWeight: 800, color: 'var(--text-main)' }}>
              {totals && totals.monthIncome > 0
                ? `${Math.max(0, Math.round(((totals.monthIncome - totals.monthExpense) / totals.monthIncome) * 100))}%`
                : '0%'}
            </div>
            <span style={{ fontSize: '12px', color: 'var(--text-dim)' }}>
              Target: 20%+ (50/30/20 Rule)
            </span>
          </div>
        </Card>
      </div>

      {/* Main Two-Column Layout */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))',
          gap: '24px',
        }}
      >
        {/* Recent Transactions List */}
        <Card
          title="Recent Transactions"
          subtitle="Your latest recorded cashflows"
          action={
            <Button
              variant="ghost"
              size="sm"
              icon={<ArrowRight size={15} />}
              onClick={() => onNavigate('transactions')}
            >
              View All
            </Button>
          }
        >
          {summary?.recentTransactions && summary.recentTransactions.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {summary.recentTransactions.map((tx) => (
                <div
                  key={tx.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '12px',
                    borderRadius: 'var(--radius-md)',
                    backgroundColor: 'var(--bg-card)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div
                      style={{
                        width: '38px',
                        height: '38px',
                        borderRadius: 'var(--radius-sm)',
                        backgroundColor: tx.type === 'income' ? 'var(--income-bg)' : 'var(--expense-bg)',
                        color: tx.type === 'income' ? 'var(--income-color)' : 'var(--expense-color)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <CategoryIcon name={tx.category_icon || 'Tag'} size={18} />
                    </div>
                    <div>
                      <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-main)' }}>
                        {tx.description || tx.category_name}
                      </div>
                      <div style={{ fontSize: '12px', color: 'var(--text-dim)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span>{tx.category_name}</span>
                        <span>•</span>
                        <span>{tx.transaction_date.slice(0, 10)}</span>
                      </div>
                    </div>
                  </div>

                  <div style={{ textAlign: 'right' }}>
                    <div
                      style={{
                        fontSize: '15px',
                        fontWeight: 700,
                        color: tx.type === 'income' ? 'var(--income-color)' : 'var(--expense-color)',
                      }}
                    >
                      {tx.type === 'income' ? '+' : '-'}
                      {currency}
                      {tx.amount.toLocaleString()}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: '36px 0', color: 'var(--text-muted)' }}>
              <p style={{ fontSize: '14px' }}>No transactions recorded yet.</p>
              <Button
                variant="primary"
                size="sm"
                onClick={onOpenAddModal}
                style={{ marginTop: '12px' }}
              >
                Add Your First Entry
              </Button>
            </div>
          )}
        </Card>

        {/* Top Expense Categories Donut */}
        <Card
          title="Monthly Expense Breakdown"
          subtitle="Top categories by spending"
          action={
            <Button
              variant="ghost"
              size="sm"
              icon={<ArrowRight size={15} />}
              onClick={() => onNavigate('analytics')}
            >
              Analytics
            </Button>
          }
        >
          {summary?.topCategories && summary.topCategories.length > 0 ? (
            <DonutChart
              data={summary.topCategories.map((c) => ({
                label: c.name,
                value: c.total_amount,
                color: c.color || '#64748b',
              }))}
              currency={currency}
            />
          ) : (
            <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-dim)' }}>
              No expenses recorded this month
            </div>
          )}
        </Card>
      </div>

      {/* Budgets & Savings Goals Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))',
          gap: '24px',
        }}
      >
        {/* Active Budgets */}
        <Card
          title="Active Budgets"
          subtitle="Spending limits for this period"
          action={
            <Button
              variant="ghost"
              size="sm"
              icon={<ArrowRight size={15} />}
              onClick={() => onNavigate('budgets')}
            >
              All Budgets
            </Button>
          }
        >
          {summary?.budgets && summary.budgets.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {summary.budgets.map((b) => (
                <div
                  key={b.id}
                  style={{
                    padding: '14px',
                    borderRadius: 'var(--radius-md)',
                    backgroundColor: 'var(--bg-card)',
                    border: '1px solid var(--border-subtle)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '8px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <CategoryIcon name={b.category_icon || 'Tag'} size={16} color={b.category_color} />
                      <span style={{ fontSize: '14px', fontWeight: 600 }}>{b.category_name}</span>
                    </div>
                    <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-main)' }}>
                      {currency}
                      {b.spent?.toLocaleString()} / {currency}
                      {b.amount.toLocaleString()}
                    </span>
                  </div>
                  <ProgressBar percentage={b.percentage || 0} dynamicBudgetColor />
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--text-dim)' }}>
                    <span>{b.period === 'weekly' ? 'Weekly' : 'Monthly'}</span>
                    <span>
                      {currency}
                      {b.remaining?.toLocaleString()} remaining
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: '30px 0', color: 'var(--text-dim)' }}>
              <p>No active budgets set</p>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => onNavigate('budgets')}
                style={{ marginTop: '10px' }}
              >
                Set a Budget
              </Button>
            </div>
          )}
        </Card>

        {/* Savings Goals */}
        <Card
          title="Savings Goals"
          subtitle="Track your progress to financial milestones"
          action={
            <Button
              variant="ghost"
              size="sm"
              icon={<ArrowRight size={15} />}
              onClick={() => onNavigate('savings-goals')}
            >
              All Goals
            </Button>
          }
        >
          {summary?.savingsGoals && summary.savingsGoals.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {summary.savingsGoals.map((g) => (
                <div
                  key={g.id}
                  style={{
                    padding: '14px',
                    borderRadius: 'var(--radius-md)',
                    backgroundColor: 'var(--bg-card)',
                    border: '1px solid var(--border-subtle)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '8px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: '14px', fontWeight: 600 }}>{g.name}</span>
                    <span style={{ fontSize: '13px', fontWeight: 700, color: g.color || 'var(--income-color)' }}>
                      {g.percentage}%
                    </span>
                  </div>
                  <ProgressBar percentage={g.percentage || 0} color={g.color} />
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--text-dim)' }}>
                    <span>
                      Saved: {currency}
                      {g.current_amount.toLocaleString()}
                    </span>
                    <span>
                      Target: {currency}
                      {g.target_amount.toLocaleString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: '30px 0', color: 'var(--text-dim)' }}>
              <p>No savings goals created</p>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => onNavigate('savings-goals')}
                style={{ marginTop: '10px' }}
              >
                Create a Goal
              </Button>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};
