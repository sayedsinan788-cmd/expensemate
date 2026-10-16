import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import { User, Category } from '../../types';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';
import { Select } from '../../components/common/Select';
import { Badge } from '../../components/common/Badge';
import { Modal } from '../../components/common/Modal';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { CategoryIcon } from '../../components/common/CategoryIcon';
import {
  ShieldCheck,
  Users,
  Tag,
  Receipt,
  Clock,
  Plus,
  Trash2,
  Edit2,
  AlertTriangle,
} from 'lucide-react';

export const AdminPage: React.FC = () => {
  const { user, isAdmin } = useAuth();

  const [stats, setStats] = useState<any>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  // Category modal states
  const [isCatModalOpen, setIsCatModalOpen] = useState(false);
  const [catName, setCatName] = useState('');
  const [catType, setCatType] = useState<'income' | 'expense'>('expense');
  const [catIcon, setCatIcon] = useState('Tag');
  const [catColor, setCatColor] = useState('#10b981');
  const [catLoading, setCatLoading] = useState(false);
  const [catError, setCatError] = useState<string | null>(null);

  // User delete confirmation
  const [userToDelete, setUserToDelete] = useState<User | null>(null);
  const [isUserDeleteOpen, setIsUserDeleteOpen] = useState(false);
  const [userDeleteLoading, setUserDeleteLoading] = useState(false);

  // Category delete confirmation
  const [catToDelete, setCatToDelete] = useState<Category | null>(null);
  const [isCatDeleteOpen, setIsCatDeleteOpen] = useState(false);
  const [catDeleteLoading, setCatDeleteLoading] = useState(false);

  useEffect(() => {
    if (isAdmin) {
      loadAdminData();
    }
  }, [isAdmin]);

  const loadAdminData = async () => {
    setLoading(true);
    try {
      const [statsData, usersData, categoriesData] = await Promise.all([
        api.admin.getStats(),
        api.admin.getUsers(),
        api.admin.getCategories(),
      ]);
      setStats(statsData);
      setUsers(usersData);
      setCategories(categoriesData);
    } catch (err) {
      console.error('Failed to load admin data', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setCatLoading(true);
    setCatError(null);

    try {
      await api.admin.createCategory({
        name: catName.trim(),
        type: catType,
        icon: catIcon,
        color: catColor,
        is_default: 1,
      });
      setIsCatModalOpen(false);
      setCatName('');
      loadAdminData();
    } catch (err: any) {
      setCatError(err.message || 'Failed to create system category.');
    } finally {
      setCatLoading(false);
    }
  };

  const handleDeleteUser = async () => {
    if (!userToDelete) return;
    setUserDeleteLoading(true);
    try {
      await api.admin.deleteUser(userToDelete.id);
      setIsUserDeleteOpen(false);
      setUserToDelete(null);
      loadAdminData();
    } catch (err) {
      console.error('Failed to delete user', err);
    } finally {
      setUserDeleteLoading(false);
    }
  };

  const handleDeleteCategory = async () => {
    if (!catToDelete) return;
    setCatDeleteLoading(true);
    try {
      await api.admin.deleteCategory(catToDelete.id);
      setIsCatDeleteOpen(false);
      setCatToDelete(null);
      loadAdminData();
    } catch (err: any) {
      alert(err.message || 'Failed to delete category.');
    } finally {
      setCatDeleteLoading(false);
    }
  };

  if (!isAdmin) {
    return (
      <Card style={{ textAlign: 'center', padding: '60px 20px' }}>
        <div style={{ color: 'var(--expense-color)', marginBottom: '14px' }}>
          <AlertTriangle size={36} />
        </div>
        <h3 style={{ fontSize: '18px', fontWeight: 700 }}>Access Restricted</h3>
        <p style={{ color: 'var(--text-muted)', fontSize: '14px', marginTop: '6px' }}>
          You must be authenticated as an administrator to access this area.
        </p>
      </Card>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
      {/* Header */}
      <div>
        <h2 style={{ fontSize: '24px', fontWeight: 800 }}>Administration Portal</h2>
        <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
          Manage registered users, maintain system default categories, and monitor health.
        </p>
      </div>

      {/* Stats row */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '16px',
        }}
      >
        <Card glow="ai">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '12px', color: 'var(--text-dim)', textTransform: 'uppercase' }}>
              Total Users
            </span>
            <Users size={18} color="var(--ai-primary)" />
          </div>
          <div style={{ fontSize: '24px', fontWeight: 800, marginTop: '8px' }}>
            {stats?.totalUsers || 0}
          </div>
        </Card>

        <Card glow="income">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '12px', color: 'var(--text-dim)', textTransform: 'uppercase' }}>
              Categories
            </span>
            <Tag size={18} color="var(--income-color)" />
          </div>
          <div style={{ fontSize: '24px', fontWeight: 800, marginTop: '8px' }}>
            {stats?.totalCategories || 0}
          </div>
        </Card>

        <Card>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '12px', color: 'var(--text-dim)', textTransform: 'uppercase' }}>
              Transactions Logged
            </span>
            <Receipt size={18} />
          </div>
          <div style={{ fontSize: '24px', fontWeight: 800, marginTop: '8px' }}>
            {stats?.totalTransactionsRecorded || 0}
          </div>
        </Card>

        <Card>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '12px', color: 'var(--text-dim)', textTransform: 'uppercase' }}>
              Uptime
            </span>
            <Clock size={18} />
          </div>
          <div style={{ fontSize: '24px', fontWeight: 800, marginTop: '8px' }}>
            {Math.floor((stats?.systemUptimeSeconds || 0) / 60)} mins
          </div>
        </Card>
      </div>

      {/* User Directory */}
      <Card title="User Accounts" subtitle="Registered platform users and roles">
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '14px' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-subtle)', color: 'var(--text-muted)', fontSize: '12px', textTransform: 'uppercase' }}>
                <th style={{ padding: '12px 16px' }}>User</th>
                <th style={{ padding: '12px 16px' }}>Email</th>
                <th style={{ padding: '12px 16px' }}>Role</th>
                <th style={{ padding: '12px 16px' }}>Joined</th>
                <th style={{ padding: '12px 16px', textAlign: 'center' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                  <td style={{ padding: '12px 16px', fontWeight: 600 }}>{u.name}</td>
                  <td style={{ padding: '12px 16px', color: 'var(--text-muted)' }}>{u.email}</td>
                  <td style={{ padding: '12px 16px' }}>
                    <Badge variant={u.role === 'admin' ? 'admin' : 'neutral'}>
                      {u.role}
                    </Badge>
                  </td>
                  <td style={{ padding: '12px 16px', color: 'var(--text-dim)' }}>
                    {u.created_at.slice(0, 10)}
                  </td>
                  <td style={{ padding: '12px 16px', textAlign: 'center' }}>
                    {u.id !== user?.id && (
                      <button
                        onClick={() => {
                          setUserToDelete(u);
                          setIsUserDeleteOpen(true);
                        }}
                        style={{ color: 'var(--expense-color)', padding: '4px' }}
                        title="Delete User"
                      >
                        <Trash2 size={16} />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Shared Categories Manager */}
      <Card
        title="Shared System Categories"
        subtitle="Manage default income & expense categories"
        action={
          <Button
            variant="primary"
            size="sm"
            icon={<Plus size={15} />}
            onClick={() => setIsCatModalOpen(true)}
          >
            Add Category
          </Button>
        }
      >
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: '12px',
          }}
        >
          {categories.map((c) => (
            <div
              key={c.id}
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
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <CategoryIcon name={c.icon} color={c.color} size={18} />
                <div>
                  <div style={{ fontSize: '13px', fontWeight: 600 }}>{c.name}</div>
                  <div style={{ fontSize: '11px', color: 'var(--text-dim)', textTransform: 'capitalize' }}>
                    {c.type} • {c.is_default ? 'System Default' : 'User Custom'}
                  </div>
                </div>
              </div>

              {c.is_default === 1 && (
                <button
                  onClick={() => {
                    setCatToDelete(c);
                    setIsCatDeleteOpen(true);
                  }}
                  style={{ color: 'var(--expense-color)', padding: '4px' }}
                  title="Delete category"
                >
                  <Trash2 size={15} />
                </button>
              )}
            </div>
          ))}
        </div>
      </Card>

      {/* Add Category Modal */}
      <Modal
        isOpen={isCatModalOpen}
        onClose={() => setIsCatModalOpen(false)}
        title="Create System Category"
      >
        <form onSubmit={handleCreateCategory} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {catError && (
            <div
              style={{
                padding: '10px',
                borderRadius: 'var(--radius-sm)',
                backgroundColor: 'var(--expense-bg)',
                color: 'var(--expense-color)',
                fontSize: '13px',
              }}
            >
              {catError}
            </div>
          )}

          <Input
            label="Category Name"
            placeholder="e.g. Subscriptions, Travel"
            value={catName}
            onChange={(e) => setCatName(e.target.value)}
            required
            autoFocus
          />

          <Select
            label="Type"
            value={catType}
            onChange={(e) => setCatType(e.target.value as any)}
            options={[
              { value: 'expense', label: 'Expense' },
              { value: 'income', label: 'Income' },
            ]}
          />

          <Select
            label="Lucide Icon"
            value={catIcon}
            onChange={(e) => setCatIcon(e.target.value)}
            options={[
              { value: 'Tag', label: 'Tag' },
              { value: 'Utensils', label: 'Utensils (Food)' },
              { value: 'ShoppingCart', label: 'Cart (Groceries)' },
              { value: 'Home', label: 'Home (Housing)' },
              { value: 'Bus', label: 'Bus (Transit)' },
              { value: 'Zap', label: 'Zap (Utilities)' },
              { value: 'Film', label: 'Film (Entertainment)' },
              { value: 'BookOpen', label: 'Book (Education)' },
              { value: 'HeartPulse', label: 'Heart (Healthcare)' },
              { value: 'Briefcase', label: 'Briefcase (Salary)' },
              { value: 'Laptop', label: 'Laptop (Freelance)' },
              { value: 'TrendingUp', label: 'TrendingUp (Investments)' },
            ]}
          />

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '6px' }}>
            <Button variant="secondary" type="button" onClick={() => setIsCatModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" loading={catLoading}>
              Create Category
            </Button>
          </div>
        </form>
      </Modal>

      {/* Confirm User Delete */}
      <ConfirmDialog
        isOpen={isUserDeleteOpen}
        onClose={() => setIsUserDeleteOpen(false)}
        onConfirm={handleDeleteUser}
        title="Delete User Account"
        message={`Are you sure you want to delete ${userToDelete?.name} (${userToDelete?.email})? All user transactions, budgets, and savings goals will be permanently deleted.`}
        confirmText="Delete User"
        danger={true}
        loading={userDeleteLoading}
      />

      {/* Confirm Category Delete */}
      <ConfirmDialog
        isOpen={isCatDeleteOpen}
        onClose={() => setIsCatDeleteOpen(false)}
        onConfirm={handleDeleteCategory}
        title="Delete Category"
        message={`Are you sure you want to delete the shared category "${catToDelete?.name}"?`}
        confirmText="Delete Category"
        danger={true}
        loading={catDeleteLoading}
      />
    </div>
  );
};
