import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import { Transaction, Category } from '../../types';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';
import { Select } from '../../components/common/Select';
import { Badge } from '../../components/common/Badge';
import { CategoryIcon } from '../../components/common/CategoryIcon';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { TransactionModal } from './TransactionModal';
import {
  Search,
  Filter,
  Plus,
  Edit2,
  Trash2,
  Download,
  Calendar,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  ScanLine,
} from 'lucide-react';

export const TransactionsPage: React.FC = () => {
  const { user } = useAuth();
  const currency = user?.currency || '₹';

  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);

  // Filters
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'income' | 'expense'>('all');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [sortBy, setSortBy] = useState<'transaction_date' | 'amount'>('transaction_date');
  const [sortOrder, setSortOrder] = useState<'DESC' | 'ASC'>('DESC');

  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [transactionToEdit, setTransactionToEdit] = useState<Transaction | null>(null);

  // Delete dialog states
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [txToDelete, setTxToDelete] = useState<Transaction | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  useEffect(() => {
    loadCategories();
  }, []);

  useEffect(() => {
    loadTransactions();
  }, [page, typeFilter, categoryFilter, startDate, endDate, sortBy, sortOrder]);

  const loadCategories = async () => {
    try {
      const data = await api.categories.list();
      setCategories(data);
    } catch (err) {
      console.error('Failed to load categories', err);
    }
  };

  const loadTransactions = async () => {
    setLoading(true);
    try {
      const params: any = {
        page,
        limit: 15,
        sortBy,
        sortOrder,
      };

      if (search.trim()) params.search = search.trim();
      if (typeFilter !== 'all') params.type = typeFilter;
      if (categoryFilter) params.categoryId = categoryFilter;
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;

      const res = await api.transactions.list(params);
      setTransactions(res.transactions);
      setTotal(res.pagination.total);
      setTotalPages(res.pagination.totalPages);
    } catch (err) {
      console.error('Failed to load transactions', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    loadTransactions();
  };

  const handleResetFilters = () => {
    setSearch('');
    setTypeFilter('all');
    setCategoryFilter('');
    setStartDate('');
    setEndDate('');
    setPage(1);
  };

  const handleDeleteConfirm = async () => {
    if (!txToDelete) return;
    setDeleteLoading(true);
    try {
      await api.transactions.delete(txToDelete.id);
      setIsDeleteOpen(false);
      setTxToDelete(null);
      loadTransactions();
    } catch (err) {
      console.error('Failed to delete transaction', err);
    } finally {
      setDeleteLoading(false);
    }
  };

  const exportCSV = () => {
    if (transactions.length === 0) return;
    const headers = ['ID', 'Date', 'Type', 'Category', 'Amount', 'Description'];
    const rows = transactions.map((t) => [
      t.id,
      t.transaction_date,
      t.type,
      `"${t.category_name || ''}"`,
      t.amount,
      `"${(t.description || '').replace(/"/g, '""')}"`,
    ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `ExpenseMate_Transactions_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Page Header */}
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '16px' }}>
        <div>
          <h2 style={{ fontSize: '24px', fontWeight: 800, color: 'var(--text-main)' }}>Transactions</h2>
          <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
            Search, filter, and review all your income and expenses.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          <Button
            variant="secondary"
            size="sm"
            icon={<Download size={15} />}
            onClick={exportCSV}
            disabled={transactions.length === 0}
          >
            Export CSV
          </Button>
          <Button
            variant="primary"
            size="sm"
            icon={<Plus size={16} />}
            onClick={() => {
              setTransactionToEdit(null);
              setIsModalOpen(true);
            }}
          >
            Add Transaction
          </Button>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <Card style={{ padding: '16px' }}>
        <form onSubmit={handleSearchSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {/* Top Row: Search Input */}
          <div style={{ width: '100%' }}>
            <Input
              placeholder="Search description or category..."
              leftIcon={<Search size={16} />}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          {/* Type Filter Buttons */}
          <div style={{ display: 'flex', gap: '6px', width: '100%' }}>
            {(['all', 'expense', 'income'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => {
                  setTypeFilter(t);
                  setPage(1);
                }}
                style={{
                  flex: 1,
                  padding: '9px 12px',
                  borderRadius: 'var(--radius-sm)',
                  fontSize: '13px',
                  fontWeight: 600,
                  textTransform: 'capitalize',
                  border: '1px solid var(--border-subtle)',
                  backgroundColor: typeFilter === t ? 'var(--primary-600)' : 'var(--bg-card)',
                  color: typeFilter === t ? '#ffffff' : 'var(--text-muted)',
                  transition: 'all var(--transition-fast)',
                  cursor: 'pointer',
                  textAlign: 'center',
                }}
              >
                {t}
              </button>
            ))}
          </div>

          {/* Grid of Selectors & Date Range */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
              gap: '12px',
            }}
          >
            {/* Category Filter */}
            <div>
              <Select
                label="Category"
                value={categoryFilter}
                onChange={(e) => {
                  setCategoryFilter(e.target.value);
                  setPage(1);
                }}
                options={[
                  { value: '', label: 'All Categories' },
                  ...categories.map((c) => ({ value: c.id, label: c.name })),
                ]}
              />
            </div>

            {/* Sort Order */}
            <div>
              <Select
                label="Sort By"
                value={`${sortBy}_${sortOrder}`}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === 'date_desc') {
                    setSortBy('transaction_date');
                    setSortOrder('DESC');
                  } else if (val === 'date_asc') {
                    setSortBy('transaction_date');
                    setSortOrder('ASC');
                  } else if (val === 'amount_desc') {
                    setSortBy('amount');
                    setSortOrder('DESC');
                  } else if (val === 'amount_asc') {
                    setSortBy('amount');
                    setSortOrder('ASC');
                  }
                  setPage(1);
                }}
                options={[
                  { value: 'date_desc', label: 'Date (Newest)' },
                  { value: 'date_asc', label: 'Date (Oldest)' },
                  { value: 'amount_desc', label: 'Amount (High to Low)' },
                  { value: 'amount_asc', label: 'Amount (Low to High)' },
                ]}
              />
            </div>

            {/* Start Date */}
            <div>
              <Input
                label="From Date"
                type="date"
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  setPage(1);
                }}
              />
            </div>

            {/* End Date */}
            <div>
              <Input
                label="To Date"
                type="date"
                value={endDate}
                onChange={(e) => {
                  setEndDate(e.target.value);
                  setPage(1);
                }}
              />
            </div>
          </div>

          {/* Filter Actions */}
          <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleResetFilters}
              style={{ flex: '1 1 auto', maxWidth: '140px' }}
            >
              Reset
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              style={{ flex: '1 1 auto', maxWidth: '140px' }}
            >
              Apply Filters
            </Button>
          </div>
        </form>
      </Card>

      {/* Transactions Table & Mobile Cards */}
      <Card style={{ padding: '0', overflow: 'hidden' }}>
        {/* Desktop Table View (Hidden on mobile) */}
        <div className="hide-on-mobile" style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '14px' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-subtle)', backgroundColor: 'var(--bg-card-hover)', color: 'var(--text-muted)', fontSize: '12px', textTransform: 'uppercase' }}>
                <th style={{ padding: '16px 20px', fontWeight: 600 }}>Category & Details</th>
                <th style={{ padding: '16px 20px', fontWeight: 600 }}>Date</th>
                <th style={{ padding: '16px 20px', fontWeight: 600 }}>Type</th>
                <th style={{ padding: '16px 20px', fontWeight: 600, textAlign: 'right' }}>Amount</th>
                <th style={{ padding: '16px 20px', fontWeight: 600, textAlign: 'center' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5} style={{ padding: '40px', textAlign: 'center', color: 'var(--text-dim)' }}>
                    Loading transactions...
                  </td>
                </tr>
              ) : transactions.length > 0 ? (
                transactions.map((tx) => (
                  <tr
                    key={tx.id}
                    style={{
                      borderBottom: '1px solid var(--border-subtle)',
                      transition: 'background var(--transition-fast)',
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--bg-card-hover)')}
                    onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                  >
                    <td style={{ padding: '16px 20px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div
                          style={{
                            width: '36px',
                            height: '36px',
                            borderRadius: 'var(--radius-sm)',
                            backgroundColor: tx.type === 'income' ? 'var(--income-bg)' : 'var(--expense-bg)',
                            color: tx.type === 'income' ? 'var(--income-color)' : 'var(--expense-color)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                          }}
                        >
                          <CategoryIcon name={tx.category_icon || 'Tag'} size={18} />
                        </div>
                        <div>
                          <div style={{ fontWeight: 600, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                            <span>{tx.description || tx.category_name}</span>
                            {tx.source === 'auto_detected' && (
                              <Badge variant="neutral" icon={<ScanLine size={12} />}>
                                Auto
                              </Badge>
                            )}
                          </div>
                          <div style={{ fontSize: '12px', color: 'var(--text-dim)' }}>
                            {tx.category_name}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td style={{ padding: '16px 20px', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                      {tx.transaction_date.slice(0, 10)}
                    </td>

                    <td style={{ padding: '16px 20px' }}>
                      <Badge variant={tx.type === 'income' ? 'income' : 'expense'}>
                        {tx.type}
                      </Badge>
                    </td>

                    <td
                      style={{
                        padding: '16px 20px',
                        textAlign: 'right',
                        fontWeight: 700,
                        fontSize: '15px',
                        color: tx.type === 'income' ? 'var(--income-color)' : 'var(--expense-color)',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {tx.type === 'income' ? '+' : '-'}
                      {currency}
                      {tx.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>

                    <td style={{ padding: '16px 20px', textAlign: 'center' }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                        <button
                          onClick={() => {
                            setTransactionToEdit(tx);
                            setIsModalOpen(true);
                          }}
                          style={{
                            padding: '6px',
                            borderRadius: 'var(--radius-sm)',
                            color: 'var(--text-muted)',
                            transition: 'color var(--transition-fast)',
                            cursor: 'pointer',
                          }}
                          title="Edit transaction"
                        >
                          <Edit2 size={16} />
                        </button>
                        <button
                          onClick={() => {
                            setTxToDelete(tx);
                            setIsDeleteOpen(true);
                          }}
                          style={{
                            padding: '6px',
                            borderRadius: 'var(--radius-sm)',
                            color: 'var(--expense-color)',
                            transition: 'color var(--transition-fast)',
                            cursor: 'pointer',
                          }}
                          title="Delete transaction"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} style={{ padding: '48px', textAlign: 'center', color: 'var(--text-dim)' }}>
                    No transactions match your current filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile Card List View (Visible on screens < 768px) */}
        <div className="show-on-mobile" style={{ display: 'none', padding: '12px' }}>
          {loading ? (
            <div style={{ padding: '36px', textAlign: 'center', color: 'var(--text-dim)', fontSize: '13px' }}>
              Loading transactions...
            </div>
          ) : transactions.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {transactions.map((tx) => (
                <div
                  key={tx.id}
                  style={{
                    padding: '14px',
                    borderRadius: 'var(--radius-md)',
                    backgroundColor: 'var(--bg-card)',
                    border: '1px solid var(--border-subtle)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '10px',
                  }}
                >
                  {/* Top: Icon + Info + Amount */}
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '10px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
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
                          flexShrink: 0,
                        }}
                      >
                        <CategoryIcon name={tx.category_icon || 'Tag'} size={18} />
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 600, fontSize: '14px', color: 'var(--text-main)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {tx.description || tx.category_name}
                        </div>
                        <div style={{ fontSize: '12px', color: 'var(--text-dim)', display: 'flex', alignItems: 'center', gap: '6px', marginTop: '2px' }}>
                          <span>{tx.category_name}</span>
                          <span>•</span>
                          <span>{tx.transaction_date.slice(0, 10)}</span>
                        </div>
                      </div>
                    </div>

                    <div style={{ textAlign: 'right', flexShrink: 0 }}>
                      <div
                        style={{
                          fontWeight: 700,
                          fontSize: '15px',
                          color: tx.type === 'income' ? 'var(--income-color)' : 'var(--expense-color)',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {tx.type === 'income' ? '+' : '-'}
                        {currency}
                        {tx.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </div>
                      <Badge variant={tx.type === 'income' ? 'income' : 'expense'} style={{ marginTop: '4px' }}>
                        {tx.type}
                      </Badge>
                    </div>
                  </div>

                  {/* Actions & Auto tag */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      paddingTop: '8px',
                      borderTop: '1px solid var(--border-subtle)',
                      fontSize: '12px',
                    }}
                  >
                    <div>
                      {tx.source === 'auto_detected' ? (
                        <Badge variant="neutral" icon={<ScanLine size={12} />}>
                          Auto-Detected
                        </Badge>
                      ) : (
                        <span style={{ color: 'var(--text-dim)', fontSize: '11px' }}>ID #{tx.id}</span>
                      )}
                    </div>

                    <div style={{ display: 'flex', gap: '6px' }}>
                      <button
                        onClick={() => {
                          setTransactionToEdit(tx);
                          setIsModalOpen(true);
                        }}
                        style={{
                          padding: '6px 12px',
                          borderRadius: 'var(--radius-sm)',
                          backgroundColor: 'var(--bg-card-hover)',
                          color: 'var(--text-main)',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          fontSize: '12px',
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                        aria-label="Edit transaction"
                      >
                        <Edit2 size={13} />
                        <span>Edit</span>
                      </button>
                      <button
                        onClick={() => {
                          setTxToDelete(tx);
                          setIsDeleteOpen(true);
                        }}
                        style={{
                          padding: '6px 12px',
                          borderRadius: 'var(--radius-sm)',
                          backgroundColor: 'var(--expense-bg)',
                          color: 'var(--expense-color)',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          fontSize: '12px',
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                        aria-label="Delete transaction"
                      >
                        <Trash2 size={13} />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ padding: '36px 12px', textAlign: 'center', color: 'var(--text-dim)', fontSize: '13px' }}>
              No transactions match your current filters.
            </div>
          )}
        </div>

        {/* Pagination Footer */}
        {totalPages > 1 && (
          <div
            style={{
              padding: '14px 16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '10px',
              borderTop: '1px solid var(--border-subtle)',
              fontSize: '12.5px',
              color: 'var(--text-muted)',
            }}
          >
            <span>
              Page {page} of {totalPages} ({total} entries)
            </span>
            <div style={{ display: 'flex', gap: '8px' }}>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
              >
                <ChevronLeft size={16} />
                Prev
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
              >
                Next
                <ChevronRight size={16} />
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* Transaction Add/Edit Modal */}
      <TransactionModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSaved={loadTransactions}
        transactionToEdit={transactionToEdit}
        currency={currency}
      />

      {/* Delete Confirmation Modal */}
      <ConfirmDialog
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        onConfirm={handleDeleteConfirm}
        title="Delete Transaction"
        message={`Are you sure you want to permanently delete this ${txToDelete?.type} of ${currency}${txToDelete?.amount}? This action cannot be undone.`}
        confirmText="Delete Entry"
        danger={true}
        loading={deleteLoading}
      />
    </div>
  );
};
