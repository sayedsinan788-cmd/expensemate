import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import { Budget } from '../../types';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { ProgressBar } from '../../components/common/ProgressBar';
import { CategoryIcon } from '../../components/common/CategoryIcon';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { BudgetModal } from './BudgetModal';
import { Plus, Edit2, Trash2, AlertCircle, CheckCircle, PieChart } from 'lucide-react';

export const BudgetsPage: React.FC = () => {
  const { user } = useAuth();
  const currency = user?.currency || '₹';

  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [budgetToEdit, setBudgetToEdit] = useState<Budget | null>(null);

  // Delete dialog states
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [budgetToDelete, setBudgetToDelete] = useState<Budget | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  useEffect(() => {
    loadBudgets();
  }, []);

  const loadBudgets = async () => {
    setLoading(true);
    try {
      const data = await api.budgets.list();
      setBudgets(data);
    } catch (err) {
      console.error('Failed to load budgets', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!budgetToDelete) return;
    setDeleteLoading(true);
    try {
      await api.budgets.delete(budgetToDelete.id);
      setIsDeleteOpen(false);
      setBudgetToDelete(null);
      loadBudgets();
    } catch (err) {
      console.error('Failed to delete budget', err);
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Header */}
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '16px' }}>
        <div>
          <h2 style={{ fontSize: '24px', fontWeight: 800, color: 'var(--text-main)' }}>Category Budgets</h2>
          <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
            Set category spending targets and monitor active limits in real time.
          </p>
        </div>

        <Button
          variant="primary"
          size="sm"
          icon={<Plus size={16} />}
          onClick={() => {
            setBudgetToEdit(null);
            setIsModalOpen(true);
          }}
        >
          Create Budget
        </Button>
      </div>

      {/* Budgets Grid */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--text-dim)' }}>
          Loading your budgets...
        </div>
      ) : budgets.length > 0 ? (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
            gap: '20px',
          }}
        >
          {budgets.map((b) => {
            const percentage = b.percentage || 0;
            const isExceeded = percentage >= 100;
            const isWarning = percentage >= 80 && percentage < 100;

            return (
              <Card
                key={b.id}
                glow={isExceeded ? 'expense' : 'none'}
                style={{
                  position: 'relative',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '14px',
                }}
              >
                {/* Header: Category & Actions */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div
                      style={{
                        width: '42px',
                        height: '42px',
                        borderRadius: 'var(--radius-md)',
                        backgroundColor: 'var(--bg-card)',
                        color: b.category_color || 'var(--income-color)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      <CategoryIcon name={b.category_icon || 'Tag'} size={20} color={b.category_color} />
                    </div>
                    <div>
                      <h3 style={{ fontSize: '16px', fontWeight: 700, color: 'var(--text-main)' }}>
                        {b.category_name}
                      </h3>
                      <span style={{ fontSize: '12px', color: 'var(--text-dim)', textTransform: 'capitalize' }}>
                        {b.period} ({b.start_date.slice(5, 10)} to {b.end_date.slice(5, 10)})
                      </span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '6px' }}>
                    <button
                      onClick={() => {
                        setBudgetToEdit(b);
                        setIsModalOpen(true);
                      }}
                      style={{
                        padding: '6px',
                        borderRadius: 'var(--radius-sm)',
                        color: 'var(--text-muted)',
                      }}
                      title="Edit Budget"
                    >
                      <Edit2 size={16} />
                    </button>
                    <button
                      onClick={() => {
                        setBudgetToDelete(b);
                        setIsDeleteOpen(true);
                      }}
                      style={{
                        padding: '6px',
                        borderRadius: 'var(--radius-sm)',
                        color: 'var(--expense-color)',
                      }}
                      title="Delete Budget"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>

                {/* Amount Metrics */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: '6px' }}>
                  <div>
                    <span style={{ fontSize: '11px', color: 'var(--text-dim)', textTransform: 'uppercase' }}>
                      Spent
                    </span>
                    <div style={{ fontSize: '20px', fontWeight: 800, color: 'var(--text-main)' }}>
                      {currency}
                      {b.spent?.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <span style={{ fontSize: '11px', color: 'var(--text-dim)', textTransform: 'uppercase' }}>
                      Cap Limit
                    </span>
                    <div style={{ fontSize: '16px', fontWeight: 600, color: 'var(--text-muted)' }}>
                      {currency}
                      {b.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </div>
                  </div>
                </div>

                {/* Progress Bar */}
                <ProgressBar percentage={percentage} height={10} showLabel dynamicBudgetColor />

                {/* Remaining / Overbudget Alert Notice */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    fontSize: '12px',
                    padding: '8px 12px',
                    borderRadius: 'var(--radius-sm)',
                    backgroundColor: isExceeded
                      ? 'var(--expense-bg)'
                      : isWarning
                      ? 'var(--warning-bg)'
                      : 'var(--bg-card)',
                    border: `1px solid ${
                      isExceeded
                        ? 'var(--expense-border)'
                        : isWarning
                        ? 'rgba(245, 158, 11, 0.3)'
                        : 'var(--border-subtle)'
                    }`,
                    color: isExceeded
                      ? 'var(--expense-color)'
                      : isWarning
                      ? 'var(--warning-color)'
                      : 'var(--text-muted)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    {isExceeded ? (
                      <AlertCircle size={15} />
                    ) : (
                      <CheckCircle size={15} />
                    )}
                    <span>
                      {isExceeded
                        ? 'Budget exceeded!'
                        : isWarning
                        ? 'Approaching limit'
                        : 'Within budget'}
                    </span>
                  </div>
                  <span style={{ fontWeight: 600 }}>
                    {isExceeded
                      ? `${currency}${Math.abs((b.spent || 0) - b.amount).toLocaleString()} over`
                      : `${currency}${b.remaining?.toLocaleString()} left`}
                  </span>
                </div>
              </Card>
            );
          })}
        </div>
      ) : (
        <Card style={{ textAlign: 'center', padding: '60px 20px' }}>
          <div
            style={{
              width: '54px',
              height: '54px',
              borderRadius: '50%',
              backgroundColor: 'rgba(16, 185, 129, 0.12)',
              color: 'var(--income-color)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 16px auto',
            }}
          >
            <PieChart size={28} />
          </div>
          <h3 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '6px', color: 'var(--text-main)' }}>
            No Budgets Created Yet
          </h3>
          <p style={{ fontSize: '14px', color: 'var(--text-muted)', maxWidth: '420px', margin: '0 auto 20px auto' }}>
            Set category limits for groceries, dining, entertainment, and transit to prevent overspending.
          </p>
          <Button
            variant="primary"
            icon={<Plus size={16} />}
            onClick={() => {
              setBudgetToEdit(null);
              setIsModalOpen(true);
            }}
          >
            Create Your First Budget
          </Button>
        </Card>
      )}

      {/* Budget Modal */}
      <BudgetModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSaved={loadBudgets}
        budgetToEdit={budgetToEdit}
        currency={currency}
      />

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        onConfirm={handleDeleteConfirm}
        title="Delete Budget"
        message={`Are you sure you want to delete the budget for "${budgetToDelete?.category_name}"? Existing transactions will remain unaffected.`}
        confirmText="Delete Budget"
        danger={true}
        loading={deleteLoading}
      />
    </div>
  );
};
