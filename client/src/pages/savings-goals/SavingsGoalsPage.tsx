import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import { SavingsGoal } from '../../types';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { ProgressBar } from '../../components/common/ProgressBar';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { Modal } from '../../components/common/Modal';
import { Input } from '../../components/common/Input';
import { SavingsGoalModal } from './SavingsGoalModal';
import { Target, Plus, Edit2, Trash2, Calendar, Coins } from 'lucide-react';

export const SavingsGoalsPage: React.FC = () => {
  const { user } = useAuth();
  const currency = user?.currency || '₹';

  const [goals, setGoals] = useState<SavingsGoal[]>([]);
  const [loading, setLoading] = useState(true);

  // Add/Edit modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [goalToEdit, setGoalToEdit] = useState<SavingsGoal | null>(null);

  // Quick Deposit/Withdraw Modal
  const [isDepositOpen, setIsDepositOpen] = useState(false);
  const [depositGoal, setDepositGoal] = useState<SavingsGoal | null>(null);
  const [depositAmount, setDepositAmount] = useState('');
  const [isAdding, setIsAdding] = useState(true);
  const [depositLoading, setDepositLoading] = useState(false);

  // Delete dialog
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [goalToDelete, setGoalToDelete] = useState<SavingsGoal | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  useEffect(() => {
    loadGoals();
  }, []);

  const loadGoals = async () => {
    setLoading(true);
    try {
      const data = await api.savingsGoals.list();
      setGoals(data);
    } catch (err) {
      console.error('Failed to load savings goals', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDepositSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!depositGoal) return;

    const delta = parseFloat(depositAmount);
    if (isNaN(delta) || delta <= 0) return;

    setDepositLoading(true);
    try {
      const newAmount = isAdding
        ? depositGoal.current_amount + delta
        : Math.max(0, depositGoal.current_amount - delta);

      await api.savingsGoals.update(depositGoal.id, {
        current_amount: newAmount,
      });

      setIsDepositOpen(false);
      setDepositGoal(null);
      setDepositAmount('');
      loadGoals();
    } catch (err) {
      console.error('Failed to update savings progress', err);
    } finally {
      setDepositLoading(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!goalToDelete) return;
    setDeleteLoading(true);
    try {
      await api.savingsGoals.delete(goalToDelete.id);
      setIsDeleteOpen(false);
      setGoalToDelete(null);
      loadGoals();
    } catch (err) {
      console.error('Failed to delete goal', err);
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Header */}
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '16px' }}>
        <div>
          <h2 style={{ fontSize: '24px', fontWeight: 800, color: 'var(--text-main)' }}>Savings Goals</h2>
          <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
            Define, update, and achieve your personal financial targets.
          </p>
        </div>

        <Button
          variant="primary"
          size="sm"
          icon={<Plus size={16} />}
          onClick={() => {
            setGoalToEdit(null);
            setIsModalOpen(true);
          }}
        >
          New Goal
        </Button>
      </div>

      {/* Grid of Goals */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--text-dim)' }}>
          Loading your savings goals...
        </div>
      ) : goals.length > 0 ? (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
            gap: '20px',
          }}
        >
          {goals.map((goal) => {
            const isCompleted = (goal.percentage || 0) >= 100;

            return (
              <Card
                key={goal.id}
                style={{
                  position: 'relative',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '16px',
                }}
              >
                {/* Header */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div
                      style={{
                        width: '42px',
                        height: '42px',
                        borderRadius: 'var(--radius-md)',
                        backgroundColor: 'var(--bg-card)',
                        color: goal.color || 'var(--income-color)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        border: `1px solid ${goal.color || 'var(--income-border)'}`,
                      }}
                    >
                      <Target size={22} />
                    </div>
                    <div>
                      <h3 style={{ fontSize: '16px', fontWeight: 700, color: 'var(--text-main)' }}>
                        {goal.name}
                      </h3>
                      {goal.target_date && (
                        <div style={{ fontSize: '12px', color: 'var(--text-dim)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <Calendar size={13} />
                          <span>Target: {goal.target_date.slice(0, 10)}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '6px' }}>
                    <button
                      onClick={() => {
                        setGoalToEdit(goal);
                        setIsModalOpen(true);
                      }}
                      style={{ padding: '6px', borderRadius: 'var(--radius-sm)', color: 'var(--text-muted)' }}
                      title="Edit Goal"
                    >
                      <Edit2 size={16} />
                    </button>
                    <button
                      onClick={() => {
                        setGoalToDelete(goal);
                        setIsDeleteOpen(true);
                      }}
                      style={{ padding: '6px', borderRadius: 'var(--radius-sm)', color: 'var(--expense-color)' }}
                      title="Delete Goal"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>

                {/* Amounts */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
                  <div>
                    <span style={{ fontSize: '11px', color: 'var(--text-dim)', textTransform: 'uppercase' }}>
                      Accumulated
                    </span>
                    <div style={{ fontSize: '22px', fontWeight: 800, color: goal.color || 'var(--income-color)' }}>
                      {currency}
                      {goal.current_amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <span style={{ fontSize: '11px', color: 'var(--text-dim)', textTransform: 'uppercase' }}>
                      Goal Target
                    </span>
                    <div style={{ fontSize: '16px', fontWeight: 600, color: 'var(--text-muted)' }}>
                      {currency}
                      {goal.target_amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </div>
                  </div>
                </div>

                {/* Progress bar */}
                <ProgressBar percentage={goal.percentage || 0} color={goal.color} height={10} showLabel />

                {/* Status info & quick update button */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: '4px' }}>
                  <span style={{ fontSize: '12px', color: 'var(--text-dim)' }}>
                    {isCompleted
                      ? 'Goal Achieved! 🎉'
                      : `${currency}${goal.remaining?.toLocaleString()} remaining`}
                  </span>

                  <Button
                    variant="secondary"
                    size="sm"
                    icon={<Coins size={14} />}
                    onClick={() => {
                      setDepositGoal(goal);
                      setDepositAmount('');
                      setIsAdding(true);
                      setIsDepositOpen(true);
                    }}
                  >
                    Update Funds
                  </Button>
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
              backgroundColor: 'rgba(99, 102, 241, 0.12)',
              color: 'var(--ai-primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 16px auto',
            }}
          >
            <Target size={28} />
          </div>
          <h3 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '6px', color: 'var(--text-main)' }}>
            No Savings Goals Defined Yet
          </h3>
          <p style={{ fontSize: '14px', color: 'var(--text-muted)', maxWidth: '420px', margin: '0 auto 20px auto' }}>
            Whether it's an emergency fund, a new computer, or travel, defining goals gives your savings clear direction.
          </p>
          <Button
            variant="primary"
            icon={<Plus size={16} />}
            onClick={() => {
              setGoalToEdit(null);
              setIsModalOpen(true);
            }}
          >
            Create Your First Goal
          </Button>
        </Card>
      )}

      {/* Goal Add/Edit Modal */}
      <SavingsGoalModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSaved={loadGoals}
        goalToEdit={goalToEdit}
        currency={currency}
      />

      {/* Deposit / Withdraw Modal */}
      <Modal
        isOpen={isDepositOpen}
        onClose={() => setIsDepositOpen(false)}
        title={`Update Saved Funds: ${depositGoal?.name}`}
        maxWidth="400px"
      >
        <form onSubmit={handleDepositSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', gap: '8px', padding: '4px', backgroundColor: 'var(--bg-input)', borderRadius: 'var(--radius-md)' }}>
            <button
              type="button"
              onClick={() => setIsAdding(true)}
              style={{
                flex: 1,
                padding: '8px',
                borderRadius: 'var(--radius-sm)',
                fontSize: '13px',
                fontWeight: 600,
                backgroundColor: isAdding ? 'var(--income-color)' : 'transparent',
                color: isAdding ? '#fff' : 'var(--text-muted)',
              }}
            >
              + Deposit
            </button>
            <button
              type="button"
              onClick={() => setIsAdding(false)}
              style={{
                flex: 1,
                padding: '8px',
                borderRadius: 'var(--radius-sm)',
                fontSize: '13px',
                fontWeight: 600,
                backgroundColor: !isAdding ? 'var(--expense-color)' : 'transparent',
                color: !isAdding ? '#fff' : 'var(--text-muted)',
              }}
            >
              - Withdraw
            </button>
          </div>

          <Input
            label={`Amount to ${isAdding ? 'Deposit' : 'Withdraw'} (${currency})`}
            type="number"
            step="0.01"
            placeholder="1000"
            value={depositAmount}
            onChange={(e) => setDepositAmount(e.target.value)}
            required
            autoFocus
          />

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '6px' }}>
            <Button variant="secondary" type="button" onClick={() => setIsDepositOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" loading={depositLoading}>
              Save Progress
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        onConfirm={handleDeleteConfirm}
        title="Delete Savings Goal"
        message={`Are you sure you want to delete "${goalToDelete?.name}"? Progress records will be deleted.`}
        confirmText="Delete Goal"
        danger={true}
        loading={deleteLoading}
      />
    </div>
  );
};
