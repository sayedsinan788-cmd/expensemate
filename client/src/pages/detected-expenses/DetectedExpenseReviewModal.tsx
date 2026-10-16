import React, { useState, useEffect } from 'react';
import { Modal } from '../../components/common/Modal';
import { Input } from '../../components/common/Input';
import { Select } from '../../components/common/Select';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { DetectedExpense, Category } from '../../types';
import { api } from '../../services/api';
import { Check, Save, Smartphone, AlertTriangle } from 'lucide-react';

export interface DetectedExpenseReviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaved: () => void;
  detection: DetectedExpense | null;
  currency?: string;
}

export const DetectedExpenseReviewModal: React.FC<DetectedExpenseReviewModalProps> = ({
  isOpen,
  onClose,
  onSaved,
  detection,
  currency = '₹',
}) => {
  const [amount, setAmount] = useState('');
  const [merchant, setMerchant] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [date, setDate] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('');
  const [description, setDescription] = useState('');
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen || !detection) return;

    setAmount(detection.amount != null ? String(detection.amount) : '');
    setMerchant(detection.merchant || '');
    setCategoryId(detection.category_id ? String(detection.category_id) : '');
    setDate((detection.transaction_date || new Date().toISOString().split('T')[0]).slice(0, 10));
    setPaymentMethod(detection.payment_method || '');
    setDescription('');
    setError(null);

    api.categories
      .list('expense')
      .then((list: Category[]) => {
        setCategories(list);
        if (!detection.category_id && list.length > 0) {
          setCategoryId(String(list[0].id));
        }
      })
      .catch((err) => console.error('Failed to load categories', err));
  }, [isOpen, detection]);

  if (!detection) return null;

  const expenseCategories = categories.filter((c) => c.type === 'expense');
  const missingAmount = detection.amount == null;

  const persist = async (mode: 'save' | 'confirm') => {
    setError(null);

    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      setError('Please enter a valid positive amount.');
      return;
    }
    if (!categoryId) {
      setError('Please select a category.');
      return;
    }

    const overrides: Record<string, any> = {
      amount: numAmount,
      merchant: merchant.trim(),
      category_id: parseInt(categoryId, 10),
      transaction_date: date,
      payment_method: paymentMethod.trim() || null,
    };

    setLoading(true);
    try {
      if (mode === 'save') {
        await api.detectedExpenses.update(detection.id, overrides);
      } else {
        await api.detectedExpenses.confirm(detection.id, {
          ...overrides,
          description: description.trim() || undefined,
        });
      }
      onSaved();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to save this detected expense.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Review Detected Expense">
      <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
        {/* Detection source banner */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            padding: '10px 12px',
            borderRadius: 'var(--radius-sm)',
            backgroundColor: 'var(--bg-input)',
            border: '1px solid var(--border-subtle)',
            fontSize: '12px',
            color: 'var(--text-muted)',
          }}
        >
          <Smartphone size={16} />
          <span>
            Detected from <strong style={{ color: 'var(--text-main)' }}>{detection.source_app_label || detection.source_app || 'a payment app'}</strong>
            {' · '}
            <Badge variant={detection.confidence === 'high' ? 'income' : detection.confidence === 'medium' ? 'warning' : 'neutral'}>
              {detection.confidence} confidence
            </Badge>
          </span>
        </div>

        {missingAmount && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px 12px',
              borderRadius: 'var(--radius-sm)',
              backgroundColor: 'var(--warning-bg)',
              color: 'var(--warning-color)',
              fontSize: '13px',
            }}
          >
            <AlertTriangle size={16} />
            <span>The amount could not be read automatically. Please enter it before confirming.</span>
          </div>
        )}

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
          label={`Amount (${detection.currency || currency})`}
          type="number"
          step="0.01"
          placeholder="0.00"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          autoFocus={missingAmount}
        />

        <Input
          label="Merchant / Payee"
          type="text"
          placeholder="e.g. Cafe Coffee Day"
          value={merchant}
          onChange={(e) => setMerchant(e.target.value)}
        />

        <Select
          label="Category"
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
          options={[
            { value: '', label: 'Select a category' },
            ...expenseCategories.map((c) => ({ value: c.id, label: c.name })),
          ]}
        />

        <Input
          label="Transaction Date"
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />

        <Input
          label="Payment Method (Optional)"
          type="text"
          placeholder="e.g. UPI, Card, Wallet"
          value={paymentMethod}
          onChange={(e) => setPaymentMethod(e.target.value)}
        />

        <Input
          label="Note (Optional)"
          type="text"
          placeholder="Add a description for your records"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', flexWrap: 'wrap' }}>
          <Button variant="secondary" type="button" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button
            variant="secondary"
            type="button"
            icon={<Save size={16} />}
            onClick={() => persist('save')}
            disabled={loading}
          >
            Save for Later
          </Button>
          <Button
            variant="primary"
            type="button"
            icon={<Check size={16} />}
            onClick={() => persist('confirm')}
            loading={loading}
          >
            Confirm & Add
          </Button>
        </div>
      </div>
    </Modal>
  );
};
