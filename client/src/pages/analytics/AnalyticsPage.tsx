import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import { AnalyticsSummary, CategoryBreakdownItem, MonthlyTrendItem } from '../../types';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { DonutChart } from '../../components/charts/DonutChart';
import { BarChart } from '../../components/charts/BarChart';
import { CategoryIcon } from '../../components/common/CategoryIcon';
import {
  TrendingUp,
  TrendingDown,
  PiggyBank,
  Receipt,
  Calendar,
  Filter,
} from 'lucide-react';

export const AnalyticsPage: React.FC = () => {
  const { user } = useAuth();
  const currency = user?.currency || '₹';

  const [summary, setSummary] = useState<AnalyticsSummary | null>(null);
  const [breakdown, setBreakdown] = useState<CategoryBreakdownItem[]>([]);
  const [trends, setTrends] = useState<MonthlyTrendItem[]>([]);
  const [type, setType] = useState<'expense' | 'income'>('expense');
  const [periodFilter, setPeriodFilter] = useState<'this-month' | 'last-30' | 'all'>('this-month');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAnalytics();
  }, [type, periodFilter]);

  const loadAnalytics = async () => {
    setLoading(true);
    try {
      let startDate: string | undefined;
      let endDate: string | undefined;

      const now = new Date();
      const year = now.getFullYear();
      const month = String(now.getMonth() + 1).padStart(2, '0');

      if (periodFilter === 'this-month') {
        startDate = `${year}-${month}-01`;
        endDate = `${year}-${month}-31`;
      } else if (periodFilter === 'last-30') {
        const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
        startDate = thirtyDaysAgo.toISOString().split('T')[0];
        endDate = now.toISOString().split('T')[0];
      }

      const [summaryData, breakdownData, trendsData] = await Promise.all([
        api.analytics.getSummary(startDate, endDate),
        api.analytics.getCategoryBreakdown(type, startDate, endDate),
        api.analytics.getTrends(),
      ]);

      setSummary(summaryData);
      setBreakdown(breakdownData);
      setTrends(trendsData);
    } catch (err) {
      console.error('Failed to load analytics', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
      {/* Header & Controls */}
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '16px' }}>
        <div>
          <h2 style={{ fontSize: '24px', fontWeight: 800, color: 'var(--text-main)' }}>Financial Analytics</h2>
          <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
            Comprehensive trends and breakdowns derived from your records.
          </p>
        </div>

        {/* Time Period Filter Pills */}
        <div style={{ display: 'flex', gap: '6px', backgroundColor: 'var(--bg-card)', padding: '4px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)' }}>
          {[
            { id: 'this-month', label: 'This Month' },
            { id: 'last-30', label: 'Last 30 Days' },
            { id: 'all', label: 'All Time' },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setPeriodFilter(item.id as any)}
              style={{
                padding: '6px 12px',
                borderRadius: 'var(--radius-sm)',
                fontSize: '13px',
                fontWeight: 600,
                backgroundColor: periodFilter === item.id ? 'var(--primary-600)' : 'transparent',
                color: periodFilter === item.id ? '#ffffff' : 'var(--text-muted)',
                transition: 'all var(--transition-fast)',
              }}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* 4 Stat Highlights */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '16px',
        }}
      >
        <Card glow="income">
          <span style={{ fontSize: '12px', color: 'var(--text-dim)', textTransform: 'uppercase' }}>
            Period Income
          </span>
          <div style={{ fontSize: '24px', fontWeight: 800, color: 'var(--income-color)', marginTop: '4px' }}>
            {currency}
            {summary ? summary.totalIncome.toLocaleString() : '0'}
          </div>
        </Card>

        <Card glow="expense">
          <span style={{ fontSize: '12px', color: 'var(--text-dim)', textTransform: 'uppercase' }}>
            Period Expenses
          </span>
          <div style={{ fontSize: '24px', fontWeight: 800, color: 'var(--expense-color)', marginTop: '4px' }}>
            {currency}
            {summary ? summary.totalExpenses.toLocaleString() : '0'}
          </div>
        </Card>

        <Card>
          <span style={{ fontSize: '12px', color: 'var(--text-dim)', textTransform: 'uppercase' }}>
            Savings Ratio
          </span>
          <div style={{ fontSize: '24px', fontWeight: 800, color: 'var(--text-main)', marginTop: '4px' }}>
            {summary ? `${summary.savingsRate}%` : '0%'}
          </div>
        </Card>

        <Card>
          <span style={{ fontSize: '12px', color: 'var(--text-dim)', textTransform: 'uppercase' }}>
            Avg Expense / Tx
          </span>
          <div style={{ fontSize: '24px', fontWeight: 800, color: 'var(--text-main)', marginTop: '4px' }}>
            {currency}
            {summary ? summary.averageExpense.toLocaleString() : '0'}
          </div>
        </Card>
      </div>

      {/* Main Charts Two-Column */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))',
          gap: '24px',
        }}
      >
        {/* Category Breakdown (Donut) */}
        <Card
          title="Category Distribution"
          subtitle="Relative breakdown by category"
          action={
            <div style={{ display: 'flex', gap: '6px' }}>
              <button
                onClick={() => setType('expense')}
                style={{
                  padding: '4px 10px',
                  borderRadius: 'var(--radius-sm)',
                  fontSize: '12px',
                  fontWeight: 600,
                  backgroundColor: type === 'expense' ? 'var(--expense-color)' : 'transparent',
                  color: type === 'expense' ? '#fff' : 'var(--text-muted)',
                }}
              >
                Expenses
              </button>
              <button
                onClick={() => setType('income')}
                style={{
                  padding: '4px 10px',
                  borderRadius: 'var(--radius-sm)',
                  fontSize: '12px',
                  fontWeight: 600,
                  backgroundColor: type === 'income' ? 'var(--income-color)' : 'transparent',
                  color: type === 'income' ? '#fff' : 'var(--text-muted)',
                }}
              >
                Income
              </button>
            </div>
          }
        >
          {breakdown.length > 0 ? (
            <DonutChart
              data={breakdown.map((b) => ({
                label: b.name,
                value: b.total_amount,
                color: b.color || '#64748b',
              }))}
              currency={currency}
              centerLabel={`Total ${type === 'expense' ? 'Expenses' : 'Income'}`}
            />
          ) : (
            <div style={{ textAlign: 'center', padding: '50px 0', color: 'var(--text-dim)' }}>
              No {type} transactions recorded for this period
            </div>
          )}
        </Card>

        {/* Monthly Trends (Bar Chart) */}
        <Card
          title="Cashflow History & Trends"
          subtitle="Monthly income vs expense progression"
        >
          <BarChart data={trends} currency={currency} height={260} />
        </Card>
      </div>

      {/* Detailed Category Table */}
      <Card title="Category Spending Table" subtitle="Detailed volume and count per category">
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '14px' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-subtle)', color: 'var(--text-muted)', fontSize: '12px', textTransform: 'uppercase' }}>
                <th style={{ padding: '12px 16px' }}>Category</th>
                <th style={{ padding: '12px 16px', textAlign: 'center' }}>Transactions</th>
                <th style={{ padding: '12px 16px', textAlign: 'right' }}>Total Volume</th>
                <th style={{ padding: '12px 16px', textAlign: 'right' }}>Share (%)</th>
              </tr>
            </thead>
            <tbody>
              {breakdown.map((item) => (
                <tr key={item.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                  <td style={{ padding: '12px 16px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <CategoryIcon name={item.icon || 'Tag'} color={item.color} size={18} />
                      <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>{item.name}</span>
                    </div>
                  </td>
                  <td style={{ padding: '12px 16px', textAlign: 'center', color: 'var(--text-muted)' }}>
                    {item.transaction_count}
                  </td>
                  <td style={{ padding: '12px 16px', textAlign: 'right', fontWeight: 700, color: 'var(--text-main)' }}>
                    {currency}
                    {item.total_amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </td>
                  <td style={{ padding: '12px 16px', textAlign: 'right', fontWeight: 600, color: item.color }}>
                    {item.percentage}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};
