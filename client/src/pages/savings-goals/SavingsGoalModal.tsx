import React, { useState, useEffect } from 'react';
import { Modal } from '../../components/common/Modal';
import { Input } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import { SavingsGoal } from '../../types';
import { api } from '../../services/api';

export interface SavingsGoalModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaved: () => void;
  goalToEdit?: SavingsGoal | null;
  currency?: string;
}

const COLOR_PALETTE = ['#10b981', '#6366f1', '#06b6d4', '#f59e0b', '#ec4899', '#8b5cf6'];

export const SavingsGoalModal: React.FC<SavingsGoalModalProps> = ({
  isOpen,
  onClose,
  onSaved,
  goalToEdit,
  currency = '₹',
}) => {
  const [name, setName] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [currentAmount, setCurrentAmount] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [color, setColor] = useState('#10b981');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      if (goalToEdit) {
        setName(goalToEdit.name);
        setTargetAmount(String(goalToEdit.target_amount));
        setCurrentAmount(String(goalToEdit.current_amount));
        setTargetDate(goalToEdit.target_date ? goalToEdit.target_date.slice(0, 10) : '');
        setColor(goalToEdit.color || '#10b981');
      } else {
        setName('');
        setTargetAmount('');
        setCurrentAmount('0');
        setTargetDate('');
        setColor('#10b981');
      }
      setError(null);
    }
  }, [isOpen, goalToEdit]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError('Please provide a goal name.');
      return;
    }

    const numTarget = parseFloat(targetAmount);
    if (isNaN(numTarget) || numTarget <= 0) {
      setError('Target amount must be a positive number.');
      return;
    }

    const numCurrent = currentAmount ? parseFloat(currentAmount) : 0;
    if (isNaN(numCurrent) || numCurrent < 0) {
      setError('Current amount cannot be negative.');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        name: name.trim(),
        target_amount: numTarget,
        current_amount: numCurrent,
        target_date: targetDate || undefined,
        color,
      };

      if (goalToEdit) {
        await api.savingsGoals.update(goalToEdit.id, payload);
      } else {
        await api.savingsGoals.create(payload);
      }

      onSaved();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to save savings goal.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={goalToEdit ? 'Edit Savings Goal' : 'Create Savings Goal'}
    >
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
        {error && (
          <div
            style={{
              padding: '10px 14px',
              borderRadius: 'var(--radius-sm)',
              backgroundColor: 'var(--expense-bg)',
              color: 'var(--expense-color)',
              fontSize: '13px',
              border: '1px solid var(--expense-border)',
            }}
          >
            {error}
          </div>
        )}

        <Input
          label="Goal Name"
          type="text"
          placeholder="e.g. Emergency Fund, Laptop, Vacation"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          autoFocus
        />

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
          <Input
            label={`Target Amount (${currency})`}
            type="number"
            step="0.01"
            placeholder="50000"
            value={targetAmount}
            onChange={(e) => setTargetAmount(e.target.value)}
            required
          />

          <Input
            label={`Saved So Far (${currency})`}
            type="number"
            step="0.01"
            placeholder="0"
            value={currentAmount}
            onChange={(e) => setCurrentAmount(e.target.value)}
          />
        </div>

        <Input
          label="Target Date (Optional)"
          type="date"
          value={targetDate}
          onChange={(e) => setTargetDate(e.target.value)}
        />

        {/* Color Palette Selector */}
        <div>
          <label style={{ fontSize: '13px', fontWeight: 500, color: 'var(--text-muted)', display: 'block', marginBottom: '8px' }}>
            Card Accent Color
          </label>
          <div style={{ display: 'flex', gap: '10px' }}>
            {COLOR_PALETTE.map((c) => (
              <button
                type="button"
                key={c}
                onClick={() => setColor(c)}
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  backgroundColor: c,
                  outline: color === c ? '3px solid var(--text-main)' : 'none',
                  outlineOffset: '2px',
                  transition: 'transform var(--transition-fast)',
                  transform: color === c ? 'scale(1.1)' : 'scale(1)',
                }}
              />
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '8px' }}>
          <Button variant="secondary" type="button" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" loading={loading}>
            {goalToEdit ? 'Save Changes' : 'Create Goal'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
