import React, { useState, useEffect } from 'react';
import { Modal } from '../../components/common/Modal';
import { Input } from '../../components/common/Input';
import { Select } from '../../components/common/Select';
import { Button } from '../../components/common/Button';
import { Budget, Category } from '../../types';
import { api } from '../../services/api';

export interface BudgetModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaved: () => void;
  budgetToEdit?: Budget | null;
  currency?: string;
}

export const BudgetModal: React.FC<BudgetModalProps> = ({
  isOpen,
  onClose,
  onSaved,
  budgetToEdit,
  currency = '₹',
}) => {
  const [categoryId, setCategoryId] = useState('');
  const [amount, setAmount] = useState('');
  const [period, setPeriod] = useState<'monthly' | 'weekly'>('monthly');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      loadCategories();
      const now = new Date();
      const year = now.getFullYear();
      const month = String(now.getMonth() + 1).padStart(2, '0');

      if (budgetToEdit) {
        setCategoryId(String(budgetToEdit.category_id));
        setAmount(String(budgetToEdit.amount));
        setPeriod(budgetToEdit.period);
        setStartDate(budgetToEdit.start_date.slice(0, 10));
        setEndDate(budgetToEdit.end_date.slice(0, 10));
      } else {
        setAmount('');
        setPeriod('monthly');
        setStartDate(`${year}-${month}-01`);
        setEndDate(`${year}-${month}-28`);
      }
      setError(null);
    }
  }, [isOpen, budgetToEdit]);

  const loadCategories = async () => {
    try {
      const list = await api.categories.list('expense');
      setCategories(list);
      if (!budgetToEdit && list.length > 0) {
        setCategoryId(String(list[0].id));
      }
    } catch (err) {
      console.error('Failed to load expense categories', err);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      setError('Please specify a positive budget amount.');
      return;
    }

    if (!categoryId) {
      setError('Please select an expense category.');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        category_id: parseInt(categoryId, 10),
        amount: numAmount,
        period,
        start_date: startDate,
        end_date: endDate,
      };

      if (budgetToEdit) {
        await api.budgets.update(budgetToEdit.id, payload);
      } else {
        await api.budgets.create(payload);
      }

      onSaved();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to save budget.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={budgetToEdit ? 'Modify Budget' : 'Set New Category Budget'}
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

        <Select
          label="Category"
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
          options={categories.map((c) => ({
            value: c.id,
            label: c.name,
          }))}
          required
        />

        <Input
          label={`Budget Limit (${currency})`}
          type="number"
          step="0.01"
          placeholder="5000.00"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          required
        />

        <Select
          label="Period"
          value={period}
          onChange={(e) => setPeriod(e.target.value as any)}
          options={[
            { value: 'monthly', label: 'Monthly' },
            { value: 'weekly', label: 'Weekly' },
          ]}
        />

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
          <Input
            label="Start Date"
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            required
          />
          <Input
            label="End Date"
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            required
          />
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '8px' }}>
          <Button variant="secondary" type="button" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" loading={loading}>
            {budgetToEdit ? 'Update Budget' : 'Create Budget'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
