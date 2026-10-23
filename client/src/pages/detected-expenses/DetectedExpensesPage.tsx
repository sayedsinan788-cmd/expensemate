import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import { detectionBridge } from '../../services/detectionBridge';
import { isDetectionSimulatorEnabled } from '../../config/appConfig';
import { DetectedExpense, DetectionCounts, DetectionStatus } from '../../types';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { CategoryIcon } from '../../components/common/CategoryIcon';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { DetectedExpenseReviewModal } from './DetectedExpenseReviewModal';
import {
  Check,
  X,
  RefreshCw,
  Smartphone,
  Inbox,
  Sparkles,
  Trash2,
  Eye,
  ScanLine,
} from 'lucide-react';

const EMPTY_COUNTS: DetectionCounts = { pending_review: 0, confirmed: 0, dismissed: 0 };

const TABS: Array<{ id: DetectionStatus; label: string }> = [
  { id: 'pending_review', label: 'Pending Review' },
  { id: 'confirmed', label: 'Confirmed' },
  { id: 'dismissed', label: 'Dismissed' },
];

export const DetectedExpensesPage: React.FC = () => {
  const { user } = useAuth();
  const currency = user?.currency || '₹';

  const [items, setItems] = useState<DetectedExpense[]>([]);
  const [counts, setCounts] = useState<DetectionCounts>(EMPTY_COUNTS);
  const [activeTab, setActiveTab] = useState<DetectionStatus>('pending_review');
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [reviewItem, setReviewItem] = useState<DetectedExpense | null>(null);
  const [isReviewOpen, setIsReviewOpen] = useState(false);

  const [isClearOpen, setIsClearOpen] = useState(false);
  const [clearLoading, setClearLoading] = useState(false);

  const nativeSupported = detectionBridge.isSupported();
  // The fake-detection helper is a developer convenience only. It never appears
  // in production, and never on a device where real detection exists.
  const simulatorEnabled = !nativeSupported && isDetectionSimulatorEnabled();

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.detectedExpenses.list();
      setItems(res.detected);
      setCounts(res.counts);
    } catch (err: any) {
      setError(err.message || 'Failed to load detected expenses.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filtered = items.filter((i) => i.detection_status === activeTab);

  const handleConfirm = async (item: DetectedExpense) => {
    setBusyId(item.id);
    setError(null);
    try {
      await api.detectedExpenses.confirm(item.id);
      setNotice(
        item.amount != null
          ? `Added ${item.currency || currency}${item.amount} to your transactions.`
          : 'Added to your transactions.'
      );
      await loadData();
    } catch (err: any) {
      setError(err.message || 'Failed to confirm this expense.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDismiss = async (item: DetectedExpense) => {
    setBusyId(item.id);
    setError(null);
    try {
      await api.detectedExpenses.dismiss(item.id);
      setNotice('Detection dismissed.');
      await loadData();
    } catch (err: any) {
      setError(err.message || 'Failed to dismiss this detection.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (item: DetectedExpense) => {
    setBusyId(item.id);
    setError(null);
    try {
      await api.detectedExpenses.remove(item.id);
      await loadData();
    } catch (err: any) {
      setError(err.message || 'Failed to delete this record.');
    } finally {
      setBusyId(null);
    }
  };

  const handleClearReviewed = async () => {
    setClearLoading(true);
    try {
      await api.detectedExpenses.clearReviewed();
      setIsClearOpen(false);
      setNotice('Pending and dismissed detections cleared.');
      await loadData();
    } catch (err: any) {
      setError(err.message || 'Failed to clear detections.');
    } finally {
      setClearLoading(false);
    }
  };

  const handleSync = async () => {
    setLoading(true);
    setError(null);
    try {
      const { uploaded, remaining } = await detectionBridge.syncPending();
      setNotice(
        uploaded > 0
          ? `Imported ${uploaded} new detection(s) from your device${remaining > 0 ? `, ${remaining} still queued` : ''}.`
          : 'No new detections on the device.'
      );
      await loadData();
    } catch (err: any) {
      setError(err.message || 'Failed to sync from device.');
    } finally {
      setLoading(false);
    }
  };

  // Browser-only helper so the review flow can be demonstrated without a device.
  const handleSimulate = async () => {
    setLoading(true);
    setError(null);
    try {
      const samples = [
        { merchant: 'Cafe Coffee Day', amount: 249, category: 'Food & Dining', method: 'UPI' },
        { merchant: 'Uber', amount: 318, category: 'Transportation', method: 'UPI' },
        { merchant: 'Amazon', amount: 1499, category: 'Shopping & Electronics', method: 'Card' },
      ];
      const pick = samples[Math.floor(Math.random() * samples.length)];
      await api.detectedExpenses.ingest({
        amount: pick.amount,
        currency,
        merchant: pick.merchant,
        transaction_date: new Date().toISOString().split('T')[0],
        suggested_category_name: pick.category,
        payment_method: pick.method,
        source_app: 'com.demo.simulator',
        source_app_label: 'Demo Simulator',
        confidence: 'high',
        dedupe_key: `demo-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        parser_id: 'demo-simulator',
      });
      setNotice('Simulated a detected expense — review it below.');
      setActiveTab('pending_review');
      await loadData();
    } catch (err: any) {
      setError(err.message || 'Failed to simulate a detection.');
    } finally {
      setLoading(false);
    }
  };

  const openReview = (item: DetectedExpense) => {
    setReviewItem(item);
    setIsReviewOpen(true);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Page header */}
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
        <div>
          <h2 style={{ fontSize: '20px', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <ScanLine size={20} color="var(--primary-400)" />
            <span>Detected Expenses</span>
          </h2>
          <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginTop: '2px' }}>
            Review payments caught from notifications. Nothing is saved until confirmed.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {nativeSupported && (
            <Button variant="secondary" size="sm" icon={<RefreshCw size={14} />} onClick={handleSync} disabled={loading}>
              Sync
            </Button>
          )}
          {simulatorEnabled && (
            <Button variant="secondary" size="sm" icon={<Sparkles size={14} />} onClick={handleSimulate} disabled={loading}>
              Simulate
            </Button>
          )}
          <Button
            variant="ghost"
            size="sm"
            icon={<Trash2 size={14} />}
            onClick={() => setIsClearOpen(true)}
            disabled={loading || (counts.pending_review === 0 && counts.dismissed === 0)}
          >
            Clear
          </Button>
        </div>
      </div>

      {/* Availability notice */}
      {!nativeSupported && (
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: '10px',
            padding: '12px 14px',
            borderRadius: 'var(--radius-md)',
            backgroundColor: 'var(--bg-input)',
            border: '1px solid var(--border-subtle)',
            fontSize: '12.5px',
            lineHeight: 1.5,
            color: 'var(--text-muted)',
          }}
        >
          <Smartphone size={16} style={{ flexShrink: 0, marginTop: '2px', color: 'var(--primary-400)' }} />
          <span>
            Automatic detection runs in the ExpenseMate Android app. On the web, you can use{' '}
            <strong style={{ color: 'var(--text-main)' }}>Simulate</strong> to test the review flow.
          </span>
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

      {notice && (
        <div
          style={{
            padding: '10px 14px',
            borderRadius: 'var(--radius-sm)',
            backgroundColor: 'var(--income-bg)',
            color: 'var(--income-color)',
            fontSize: '13px',
            border: '1px solid var(--income-border)',
          }}
        >
          {notice}
        </div>
      )}

      {/* Tabs */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: '8px',
          width: '100%',
        }}
      >
        {TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          const count = counts[tab.id];
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
                padding: '9px 8px',
                borderRadius: 'var(--radius-sm)',
                fontSize: '12.5px',
                fontWeight: 600,
                border: '1px solid var(--border-subtle)',
                backgroundColor: isActive ? 'var(--primary-600)' : 'var(--bg-card)',
                color: isActive ? '#ffffff' : 'var(--text-muted)',
                transition: 'all var(--transition-fast)',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              <span>{tab.id === 'pending_review' ? 'Pending' : tab.label}</span>
              <span
                style={{
                  fontSize: '11px',
                  fontWeight: 700,
                  padding: '1px 6px',
                  borderRadius: 'var(--radius-full)',
                  backgroundColor: isActive ? 'rgba(255,255,255,0.25)' : 'var(--bg-badge)',
                }}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* List */}
      {loading && items.length === 0 ? (
        <Card style={{ padding: '24px 16px' }}>
          <div style={{ textAlign: 'center', color: 'var(--text-dim)', fontSize: '13px' }}>
            Loading detected expenses...
          </div>
        </Card>
      ) : filtered.length === 0 ? (
        <Card style={{ padding: '24px 16px' }}>
          <div
            style={{
              padding: '24px 12px',
              textAlign: 'center',
              color: 'var(--text-dim)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '10px',
            }}
          >
            <div
              style={{
                width: '52px',
                height: '52px',
                borderRadius: '50%',
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border-subtle)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--text-dim)',
              }}
            >
              <Inbox size={26} />
            </div>
            <div style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-muted)' }}>
              {activeTab === 'pending_review' ? 'No expenses waiting for review' : `No ${activeTab} detections`}
            </div>
            <div style={{ fontSize: '13px', maxWidth: '380px', color: 'var(--text-dim)', lineHeight: 1.4 }}>
              {activeTab === 'pending_review'
                ? 'When a payment notification arrives, it will appear here for you to verify before adding.'
                : 'Nothing to show in this tab.'}
            </div>
            {simulatorEnabled && activeTab === 'pending_review' && (
              <Button
                variant="secondary"
                size="sm"
                icon={<Sparkles size={14} />}
                onClick={handleSimulate}
                loading={loading}
                style={{ marginTop: '8px' }}
              >
                Simulate Test Expense
              </Button>
            )}
          </div>
        </Card>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {filtered.map((item) => {
            const isBusy = busyId === item.id;
            return (
              <Card key={item.id} style={{ padding: '14px 16px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {/* Top section: Icon + Details + Amount */}
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
                      <div
                        style={{
                          width: '40px',
                          height: '40px',
                          borderRadius: 'var(--radius-sm)',
                          backgroundColor: 'var(--expense-bg)',
                          color: 'var(--expense-color)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                        }}
                      >
                        <CategoryIcon name={item.category_icon || 'Tag'} size={20} />
                      </div>

                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 600, fontSize: '14px', color: 'var(--text-main)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {item.merchant || 'Unknown merchant'}
                        </div>
                        <div style={{ fontSize: '12px', color: 'var(--text-dim)', display: 'flex', flexWrap: 'wrap', gap: '4px', alignItems: 'center', marginTop: '2px' }}>
                          <span>{item.category_name || item.suggested_category_name || 'Uncategorized'}</span>
                          {item.payment_method && <span>• {item.payment_method}</span>}
                          {item.transaction_date && <span>• {item.transaction_date.slice(0, 10)}</span>}
                        </div>
                      </div>
                    </div>

                    <div style={{ textAlign: 'right', flexShrink: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: '16px', color: 'var(--expense-color)', whiteSpace: 'nowrap' }}>
                        {item.amount != null
                          ? `-${item.currency || currency}${item.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}`
                          : 'Amount unknown'}
                      </div>
                      <Badge
                        variant={item.confidence === 'high' ? 'income' : item.confidence === 'medium' ? 'warning' : 'neutral'}
                        style={{ marginTop: '4px' }}
                      >
                        {item.confidence}
                      </Badge>
                    </div>
                  </div>

                  {item.source_app_label && (
                    <div style={{ fontSize: '11px', color: 'var(--text-dim)', marginTop: '-4px' }}>
                      Detected via {item.source_app_label}
                    </div>
                  )}

                  {/* Actions Bar */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      paddingTop: '8px',
                      borderTop: '1px solid var(--border-subtle)',
                      flexWrap: 'wrap',
                    }}
                  >
                    {item.detection_status === 'pending_review' && (
                      <>
                        <Button
                          variant="primary"
                          size="sm"
                          icon={<Check size={14} />}
                          onClick={() => handleConfirm(item)}
                          loading={isBusy}
                          style={{ flex: '1 1 auto', minWidth: '90px' }}
                        >
                          Confirm
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          icon={<Eye size={14} />}
                          onClick={() => openReview(item)}
                          disabled={isBusy}
                          style={{ flex: '1 1 auto', minWidth: '80px' }}
                        >
                          Review
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          icon={<X size={14} />}
                          onClick={() => handleDismiss(item)}
                          disabled={isBusy}
                          style={{ flex: '0 0 auto' }}
                        >
                          Dismiss
                        </Button>
                      </>
                    )}

                    {item.detection_status !== 'pending_review' && (
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                        <span style={{ fontSize: '12px', color: item.detection_status === 'confirmed' ? 'var(--income-color)' : 'var(--text-dim)' }}>
                          {item.detection_status === 'confirmed'
                            ? (item.confirmed_transaction_id ? `Linked #${item.confirmed_transaction_id}` : 'Confirmed')
                            : 'Dismissed'}
                        </span>
                        <button
                          onClick={() => handleDelete(item)}
                          disabled={isBusy}
                          title="Delete record"
                          style={{
                            padding: '6px 10px',
                            borderRadius: 'var(--radius-sm)',
                            color: 'var(--expense-color)',
                            backgroundColor: 'var(--expense-bg)',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                            fontSize: '12px',
                            fontWeight: 600,
                            cursor: 'pointer',
                          }}
                        >
                          <Trash2 size={14} />
                          <span>Delete</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Review modal */}
      <DetectedExpenseReviewModal
        isOpen={isReviewOpen}
        onClose={() => setIsReviewOpen(false)}
        onSaved={loadData}
        detection={reviewItem}
        currency={currency}
      />

      {/* Clear confirmation */}
      <ConfirmDialog
        isOpen={isClearOpen}
        onClose={() => setIsClearOpen(false)}
        onConfirm={handleClearReviewed}
        title="Clear Reviewed Detections"
        message="This removes all pending and dismissed detection records. Confirmed expenses already added to your transactions are kept. Continue?"
        confirmText="Clear"
        danger={true}
        loading={clearLoading}
      />
    </div>
  );
};
