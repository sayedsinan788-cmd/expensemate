import React, { useState, useEffect } from 'react';
import { Modal } from '../../components/common/Modal';
import { Input } from '../../components/common/Input';
import { Select } from '../../components/common/Select';
import { Button } from '../../components/common/Button';
import { Transaction, Category } from '../../types';
import { api } from '../../services/api';
import { ArrowDownLeft, ArrowUpRight } from 'lucide-react';

export interface TransactionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaved: () => void;
  transactionToEdit?: Transaction | null;
  currency?: string;
}

export const TransactionModal: React.FC<TransactionModalProps> = ({
  isOpen,
  onClose,
  onSaved,
  transactionToEdit,
  currency = '₹',
}) => {
  const [type, setType] = useState<'expense' | 'income'>('expense');
  const [amount, setAmount] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      loadCategories();
      if (transactionToEdit) {
        setType(transactionToEdit.type);
        setAmount(String(transactionToEdit.amount));
        setCategoryId(String(transactionToEdit.category_id));
        setDescription(transactionToEdit.description || '');
        setDate(transactionToEdit.transaction_date.slice(0, 10));
      } else {
        // Reset defaults
        setType('expense');
        setAmount('');
        setDescription('');
        setDate(new Date().toISOString().split('T')[0]);
      }
      setError(null);
    }
  }, [isOpen, transactionToEdit]);

  const loadCategories = async () => {
    try {
      const list = await api.categories.list();
      setCategories(list);
      if (!transactionToEdit && list.length > 0) {
        const matching = list.find((c: Category) => c.type === 'expense');
        if (matching) setCategoryId(String(matching.id));
      }
    } catch (err) {
      console.error('Failed to load categories', err);
    }
  };

  // Filter categories by selected type
  const availableCategories = categories.filter((c) => c.type === type);

  // Auto-select first matching category if current doesn't match type
  useEffect(() => {
    if (availableCategories.length > 0) {
      const match = availableCategories.find((c) => String(c.id) === categoryId);
      if (!match) {
        setCategoryId(String(availableCategories[0].id));
      }
    }
  }, [type, availableCategories, categoryId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      setError('Please enter a valid positive amount.');
      return;
    }

    if (!categoryId) {
      setError('Please select a valid category.');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        type,
        amount: numAmount,
        category_id: parseInt(categoryId, 10),
        description: description.trim(),
        transaction_date: date,
      };

      if (transactionToEdit) {
        await api.transactions.update(transactionToEdit.id, payload);
      } else {
        await api.transactions.create(payload);
      }

      onSaved();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to save transaction.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={transactionToEdit ? 'Edit Transaction' : 'Record New Transaction'}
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

        {/* Transaction Type Segmented Switcher */}
        <div style={{ display: 'flex', gap: '8px', padding: '4px', backgroundColor: 'var(--bg-input)', borderRadius: 'var(--radius-md)' }}>
          <button
            type="button"
            onClick={() => setType('expense')}
            style={{
              flex: 1,
              padding: '10px',
              borderRadius: 'var(--radius-sm)',
              fontSize: '14px',
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              backgroundColor: type === 'expense' ? 'var(--expense-color)' : 'transparent',
              color: type === 'expense' ? '#ffffff' : 'var(--text-muted)',
              transition: 'all var(--transition-fast)',
            }}
          >
            <ArrowDownLeft size={16} />
            <span>Expense</span>
          </button>

          <button
            type="button"
            onClick={() => setType('income')}
            style={{
              flex: 1,
              padding: '10px',
              borderRadius: 'var(--radius-sm)',
              fontSize: '14px',
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              backgroundColor: type === 'income' ? 'var(--income-color)' : 'transparent',
              color: type === 'income' ? '#ffffff' : 'var(--text-muted)',
              transition: 'all var(--transition-fast)',
            }}
          >
            <ArrowUpRight size={16} />
            <span>Income</span>
          </button>
        </div>

        {/* Amount Input */}
        <Input
          label={`Amount (${currency})`}
          type="number"
          step="0.01"
          placeholder="0.00"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          required
          autoFocus
        />

        {/* Category Selector */}
        <Select
          label="Category"
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
          options={availableCategories.map((c) => ({
            value: c.id,
            label: c.name,
          }))}
          required
        />

        {/* Transaction Date */}
        <Input
          label="Transaction Date"
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          required
        />

        {/* Description */}
        <Input
          label="Description / Note (Optional)"
          type="text"
          placeholder="e.g. Supermarket grocery shopping, Project stipend"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />

        {/* Action Buttons */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '8px' }}>
          <Button variant="secondary" type="button" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" loading={loading}>
            {transactionToEdit ? 'Save Changes' : 'Record Transaction'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
