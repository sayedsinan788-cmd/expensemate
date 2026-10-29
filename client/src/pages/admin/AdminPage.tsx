import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowDownCircle,
  ArrowUpCircle,
  CheckCircle2,
  Database,
  LayoutDashboard,
  Lock,
  Moon,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Server,
  Settings as SettingsIcon,
  ShieldCheck,
  Sparkles,
  Sun,
  Tags,
  Trash2,
  Users,
  XCircle,
  MessageSquarePlus,
  Star,
  Bug,
  Lightbulb,
  TrendingUp,
  MessageCircle,
  Clock,
  type LucideIcon,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { api } from '../../services/api';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';
import { Badge } from '../../components/common/Badge';
import { Modal } from '../../components/common/Modal';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { CategoryIcon } from '../../components/common/CategoryIcon';
import { FeedbackItem, FeedbackStatus, FeedbackType } from '../../types';
import './AdminPage.css';

export type AdminTab = 'overview' | 'users' | 'categories' | 'feedback' | 'ai' | 'system' | 'audit' | 'settings';
type StatusTone = 'good' | 'warn' | 'bad' | 'muted';

export interface AdminPageProps {
  activeTab?: AdminTab;
  onTabChange?: (tab: AdminTab) => void;
}

interface AdminUser {
  id: number;
  name: string;
  email: string;
  role: 'user' | 'admin';
  created_at: string;
}

interface AdminCategory {
  id: number;
  name: string;
  type: 'income' | 'expense';
  icon: string;
  color: string;
  is_default: number;
}

interface OverviewData {
  totals: {
    totalUsers: number;
    activeUsers: number;
    admins: number;
    totalCategories: number;
    totalTransactions: number;
    totalBudgets: number;
    totalSavingsGoals: number;
  };
  growth: {
    newLast7Days: number;
    newLast30Days: number;
    transactionsLast7Days: number;
  };
  recentUsers: AdminUser[];
  system: {
    nodeVersion: string;
    uptimeSeconds: number;
    env: string;
  };
}

interface SystemHealth {
  backend: {
    status: string;
    uptimeSeconds: number;
    env: string;
    nodeVersion: string;
  };
  database: {
    connected: boolean;
    type: string;
    path?: string;
    size?: string;
  };
  ai: {
    configured: boolean;
    provider: string;
    model: string;
    hasKey: boolean;
    error?: string;
  };
  timestamp: string;
}

interface AuditData {
  logs: Array<{ id: number; action: string; user?: string; timestamp?: string }>;
  note?: string;
}

interface AITestResult {
  connected: boolean;
  provider?: string;
  model?: string;
  latencyMs?: number;
  code?: string;
  message?: string;
}

interface FlashMessage {
  kind: 'success' | 'error';
  message: string;
}

const NAV_ITEMS: Array<{ id: AdminTab; label: string; icon: LucideIcon }> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'users', label: 'User Management', icon: Users },
  { id: 'categories', label: 'Categories', icon: Tags },
  { id: 'feedback', label: 'User Feedback', icon: MessageSquarePlus },
  { id: 'ai', label: 'AI Configuration', icon: Sparkles },
  { id: 'system', label: 'System Health', icon: Activity },
  { id: 'audit', label: 'Security & Audit Logs', icon: ShieldCheck },
  { id: 'settings', label: 'Settings', icon: SettingsIcon },
];

function formatDate(value?: string): string {
  if (!value) return '—';
  const normalized = value.includes('T') ? value : `${value.replace(' ', 'T')}Z`;
  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) return value.slice(0, 10);
  return date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

function formatDateTime(value?: string): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatUptime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '—';
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}

function errorMessage(err: unknown, fallback: string): string {
  return err instanceof Error && err.message ? err.message : fallback;
}

function initialFor(name: string): string {
  return (name.trim().charAt(0) || '?').toUpperCase();
}

function StatusValue({ tone, label }: { tone: StatusTone; label: string }) {
  return (
    <span className="admin-status-value">
      <span className={`status-dot ${tone}`} />
      {label}
    </span>
  );
}

function StatusRow({
  icon,
  label,
  detail,
  tone,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  detail: string;
  tone: StatusTone;
  value: string;
}) {
  return (
    <div className="admin-status-row">
      <div className="admin-status-main">
        <div className="admin-status-label">
          {icon}
          {label}
        </div>
        <div className="admin-status-detail">{detail}</div>
      </div>
      <StatusValue tone={tone} label={value} />
    </div>
  );
}

function DetailRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="admin-detail-row">
      <span className="admin-detail-label">{label}</span>
      <span className="admin-detail-value">{value}</span>
    </div>
  );
}

function MetricCard({
  label,
  value,
  hint,
  icon,
}: {
  label: string;
  value: React.ReactNode;
  hint: string;
  icon: React.ReactNode;
}) {
  return (
    <Card className="admin-stat">
      <div className="admin-stat-head">
        <span className="admin-stat-label">{label}</span>
        <span style={{ color: 'var(--text-dim)', display: 'inline-flex' }}>{icon}</span>
      </div>
      <div className="admin-stat-value">{value}</div>
      <div className="admin-stat-hint">{hint}</div>
    </Card>
  );
}

function EmptyState({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) {
  return (
    <div className="admin-empty">
      <div style={{ color: 'var(--text-dim)' }}>{icon}</div>
      <div className="admin-empty-title">{title}</div>
      <div className="admin-empty-text">{text}</div>
    </div>
  );
}

export const AdminPage: React.FC<AdminPageProps> = ({ activeTab, onTabChange }) => {
  const { user, isAdmin } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const [internalTab, setInternalTab] = useState<AdminTab>('overview');
  const tab = activeTab || internalTab;
  const setTab = (newTab: AdminTab) => {
    setInternalTab(newTab);
    onTabChange?.(newTab);
  };
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [flash, setFlash] = useState<FlashMessage | null>(null);

  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [health, setHealth] = useState<SystemHealth | null>(null);
  const [healthError, setHealthError] = useState(false);
  const [audit, setAudit] = useState<AuditData | null>(null);

  const [userQuery, setUserQuery] = useState('');
  const [roleConfirm, setRoleConfirm] = useState<{
    user: AdminUser;
    action: 'promote' | 'demote';
  } | null>(null);
  const [deleteUserTarget, setDeleteUserTarget] = useState<AdminUser | null>(null);

  const [categoryFilter, setCategoryFilter] = useState<'all' | 'income' | 'expense'>('all');
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<AdminCategory | null>(null);
  const [categoryName, setCategoryName] = useState('');
  const [categoryType, setCategoryType] = useState<'income' | 'expense'>('expense');
  const [categoryIcon, setCategoryIcon] = useState('Tag');
  const [categoryColor, setCategoryColor] = useState('#10b981');
  const [categoryError, setCategoryError] = useState('');
  const [categorySaving, setCategorySaving] = useState(false);
  const [deleteCategoryTarget, setDeleteCategoryTarget] = useState<AdminCategory | null>(null);

  const [aiTesting, setAiTesting] = useState(false);
  const [aiTest, setAiTest] = useState<AITestResult | null>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState('');
  const [passwordSaving, setPasswordSaving] = useState(false);

  const [feedbacks, setFeedbacks] = useState<FeedbackItem[]>([]);
  const [feedbackLoading, setFeedbackLoading] = useState(false);
  const [feedbackStatusFilter, setFeedbackStatusFilter] = useState<'all' | 'pending' | 'reviewed' | 'resolved'>('all');
  const [feedbackTypeFilter, setFeedbackTypeFilter] = useState<'all' | 'general' | 'bug' | 'feature' | 'improvement'>('all');
  const [feedbackSearch, setFeedbackSearch] = useState('');
  const [selectedFeedback, setSelectedFeedback] = useState<FeedbackItem | null>(null);
  const [editStatus, setEditStatus] = useState<FeedbackStatus>('pending');
  const [editAdminNotes, setEditAdminNotes] = useState('');
  const [savingFeedback, setSavingFeedback] = useState(false);
  const [deleteFeedbackTarget, setDeleteFeedbackTarget] = useState<FeedbackItem | null>(null);

  const loadFeedbacks = useCallback(async () => {
    if (!isAdmin) return;
    setFeedbackLoading(true);
    try {
      const res: any = await api.admin.getFeedback({
        status: feedbackStatusFilter,
        type: feedbackTypeFilter,
        search: feedbackSearch,
      });
      setFeedbacks((Array.isArray(res) ? res : (res?.items || res?.feedback || [])) as FeedbackItem[]);
    } catch (err) {
      console.error('Failed to load feedback:', err);
    } finally {
      setFeedbackLoading(false);
    }
  }, [isAdmin, feedbackStatusFilter, feedbackTypeFilter, feedbackSearch]);

  const loadAll = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    setError(null);
    setAiTest(null);

    const [overviewRes, usersRes, categoriesRes, healthRes, auditRes, feedbackRes] = await Promise.allSettled([
      api.admin.getOverview(),
      api.admin.getUsers(),
      api.admin.getCategories(),
      api.admin.getSystemHealth(),
      api.admin.getAuditLogs(),
      api.admin.getFeedback({ status: feedbackStatusFilter, type: feedbackTypeFilter, search: feedbackSearch }),
    ]);

    if (overviewRes.status === 'fulfilled') setOverview(overviewRes.value as OverviewData);
    if (usersRes.status === 'fulfilled') setUsers(usersRes.value as AdminUser[]);
    if (categoriesRes.status === 'fulfilled') setCategories(categoriesRes.value as AdminCategory[]);
    if (auditRes.status === 'fulfilled') setAudit(auditRes.value as AuditData);
    if (feedbackRes.status === 'fulfilled') {
      const fData: any = feedbackRes.value;
      setFeedbacks((Array.isArray(fData) ? fData : (fData?.items || fData?.feedback || [])) as FeedbackItem[]);
    }

    if (healthRes.status === 'fulfilled') {
      setHealth(healthRes.value as SystemHealth);
      setHealthError(false);
    } else {
      setHealth(null);
      setHealthError(true);
    }

    const failed = [overviewRes, usersRes, categoriesRes, healthRes, auditRes].find(
      (result) => result.status === 'rejected'
    );
    if (failed && failed.status === 'rejected') {
      setError(errorMessage(failed.reason, 'Some admin data could not be loaded.'));
    }

    setLoading(false);
  }, [isAdmin]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (tab === 'feedback') {
      loadFeedbacks();
    }
  }, [tab, loadFeedbacks]);

  const handleOpenFeedbackModal = (item: FeedbackItem) => {
    setSelectedFeedback(item);
    setEditStatus(item.status);
    setEditAdminNotes(item.admin_notes || '');
  };

  const handleSaveFeedbackStatus = async () => {
    if (!selectedFeedback) return;
    setSavingFeedback(true);
    try {
      await api.admin.updateFeedbackStatus(selectedFeedback.id, {
        status: editStatus,
        admin_notes: editAdminNotes,
      });
      notify('success', 'Feedback status updated.');
      setSelectedFeedback(null);
      loadFeedbacks();
    } catch (err) {
      notify('error', errorMessage(err, 'Failed to update feedback status.'));
    } finally {
      setSavingFeedback(false);
    }
  };

  const performDeleteFeedback = async () => {
    if (!deleteFeedbackTarget) return;
    try {
      await api.admin.deleteFeedback(deleteFeedbackTarget.id);
      notify('success', 'Feedback deleted.');
      setDeleteFeedbackTarget(null);
      loadFeedbacks();
    } catch (err) {
      notify('error', errorMessage(err, 'Failed to delete feedback.'));
    }
  };

  useEffect(() => {
    if (!flash) return;
    const timer = window.setTimeout(() => setFlash(null), 5000);
    return () => window.clearTimeout(timer);
  }, [flash]);

  const filteredUsers = useMemo(() => {
    const query = userQuery.trim().toLowerCase();
    if (!query) return users;
    return users.filter(
      (entry) =>
        entry.name.toLowerCase().includes(query) || entry.email.toLowerCase().includes(query)
    );
  }, [users, userQuery]);

  const filteredCategories = useMemo(
    () =>
      categories.filter((category) => categoryFilter === 'all' || category.type === categoryFilter),
    [categories, categoryFilter]
  );

  const backendTone: StatusTone = health ? 'good' : healthError ? 'bad' : 'muted';
  const backendLabel = health ? 'Available' : healthError ? 'Unavailable' : 'Checking';
  const dbTone: StatusTone = health
    ? health.database.connected
      ? 'good'
      : 'bad'
    : healthError
      ? 'bad'
      : 'muted';
  const dbLabel = health
    ? health.database.connected
      ? 'Connected'
      : 'Disconnected'
    : healthError
      ? 'Unavailable'
      : 'Checking';
  const aiTone: StatusTone = health
    ? health.ai.error
      ? 'bad'
      : health.ai.configured
        ? 'good'
        : 'warn'
    : 'muted';
  const aiLabel = health
    ? health.ai.error
      ? 'Error'
      : health.ai.configured
        ? 'Configured'
        : 'Not configured'
    : 'Checking';
  const overallTone: StatusTone = health
    ? health.database.connected
      ? 'good'
      : 'bad'
    : healthError
      ? 'bad'
      : 'muted';
  const overallLabel = health
    ? health.database.connected
      ? 'Healthy'
      : 'Degraded'
    : healthError
      ? 'Unavailable'
      : 'Checking';
  const displayProvider = health
    ? health.ai.provider === 'mock'
      ? 'Mock (local)'
      : health.ai.provider
    : '—';

  const notify = (kind: FlashMessage['kind'], message: string) => {
    setFlash({ kind, message });
  };

  const performRoleChange = async () => {
    if (!roleConfirm) return;
    setLoading(true);
    try {
      await api.admin.updateUserStatus(roleConfirm.user.id, { action: roleConfirm.action });
      notify(
        'success',
        roleConfirm.action === 'promote'
          ? `${roleConfirm.user.name} is now an administrator.`
          : `${roleConfirm.user.name} is now a regular user.`
      );
      setRoleConfirm(null);
      await loadAll();
    } catch (err) {
      notify('error', errorMessage(err, 'Could not update this account.'));
    } finally {
      setLoading(false);
    }
  };

  const performDeleteUser = async () => {
    if (!deleteUserTarget) return;
    setLoading(true);
    try {
      await api.admin.deleteUser(deleteUserTarget.id);
      notify('success', `${deleteUserTarget.name}'s account was deleted.`);
      setDeleteUserTarget(null);
      await loadAll();
    } catch (err) {
      notify('error', errorMessage(err, 'Could not delete this account.'));
    } finally {
      setLoading(false);
    }
  };

  const openCreateCategory = () => {
    setEditingCategory(null);
    setCategoryName('');
    setCategoryType('expense');
    setCategoryIcon('Tag');
    setCategoryColor('#10b981');
    setCategoryError('');
    setCategoryModalOpen(true);
  };

  const openEditCategory = (category: AdminCategory) => {
    setEditingCategory(category);
    setCategoryName(category.name);
    setCategoryType(category.type);
    setCategoryIcon(category.icon || 'Tag');
    setCategoryColor(category.color || '#10b981');
    setCategoryError('');
    setCategoryModalOpen(true);
  };

  const saveCategory = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!categoryName.trim()) {
      setCategoryError('Category name is required.');
      return;
    }

    setCategorySaving(true);
    setCategoryError('');
    try {
      if (editingCategory) {
        await api.admin.updateCategory(editingCategory.id, {
          name: categoryName.trim(),
          icon: categoryIcon.trim() || 'Tag',
          color: categoryColor,
        });
        notify('success', 'Category updated.');
      } else {
        await api.admin.createCategory({
          name: categoryName.trim(),
          type: categoryType,
          icon: categoryIcon.trim() || 'Tag',
          color: categoryColor,
          is_default: 1,
        });
        notify('success', 'Category created.');
      }
      setCategoryModalOpen(false);
      await loadAll();
    } catch (err) {
      setCategoryError(errorMessage(err, 'Could not save this category.'));
    } finally {
      setCategorySaving(false);
    }
  };

  const performDeleteCategory = async () => {
    if (!deleteCategoryTarget) return;
    setLoading(true);
    try {
      await api.admin.deleteCategory(deleteCategoryTarget.id);
      notify('success', `${deleteCategoryTarget.name} was removed.`);
      setDeleteCategoryTarget(null);
      await loadAll();
    } catch (err) {
      notify('error', errorMessage(err, 'Could not delete this category. It may still be in use.'));
    } finally {
      setLoading(false);
    }
  };

  const testAI = async () => {
    setAiTesting(true);
    setAiTest(null);
    try {
      const result = (await api.admin.testAIConnection()) as AITestResult;
      setAiTest(result);
    } catch (err) {
      setAiTest({
        connected: false,
        message: errorMessage(err, 'Could not reach the AI service.'),
      });
    } finally {
      setAiTesting(false);
    }
  };

  const savePassword = async (event: React.FormEvent) => {
    event.preventDefault();
    setPasswordError('');
    setPasswordSuccess('');

    if (newPassword.length < 6) {
      setPasswordError('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('New passwords do not match.');
      return;
    }

    setPasswordSaving(true);
    try {
      await api.auth.updatePassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordSuccess('Password updated successfully.');
      notify('success', 'Administrator password updated.');
    } catch (err) {
      setPasswordError(errorMessage(err, 'Could not update the password.'));
    } finally {
      setPasswordSaving(false);
    }
  };

  if (!isAdmin) {
    return (
      <Card>
        <div className="admin-restricted">
          <ShieldCheck size={32} className="admin-restricted-icon" />
          <h2 className="admin-empty-title">Administrator access required</h2>
          <p className="admin-empty-text">
            This area is restricted to administrator accounts. Sign in with an administrator account
            to continue.
          </p>
        </div>
      </Card>
    );
  }

  const overviewTab = (
    <>
      <div className="admin-stat-grid">
        <MetricCard
          label="Total registered users"
          value={overview ? overview.totals.totalUsers.toLocaleString() : '—'}
          hint={
            overview
              ? `${overview.totals.admins} administrator${overview.totals.admins === 1 ? '' : 's'}`
              : 'Live account count'
          }
          icon={<Users size={18} />}
        />
        <MetricCard
          label="Total transactions"
          value={overview ? overview.totals.totalTransactions.toLocaleString() : '—'}
          hint={
            overview
              ? `${overview.growth.transactionsLast7Days} in the last 7 days`
              : 'Live transaction count'
          }
          icon={<ArrowUpCircle size={18} />}
        />
        <MetricCard
          label="AI service status"
          value={aiLabel}
          hint={health ? `${displayProvider} • ${health.ai.model}` : 'Provider configuration'}
          icon={<Sparkles size={18} />}
        />
        <MetricCard
          label="Actual system health status"
          value={overallLabel}
          hint="Backend and database status"
          icon={<Activity size={18} />}
        />
      </div>

      <div className="admin-content-grid">
        <Card
          title="Recent registrations"
          subtitle="Newest accounts"
          action={
            <Button variant="ghost" size="sm" onClick={() => setTab('users')}>
              View all
            </Button>
          }
        >
          {overview && overview.recentUsers.length > 0 ? (
            <div className="admin-reg-list">
              {overview.recentUsers.map((entry) => (
                <div className="admin-reg-row" key={entry.id}>
                  <div className="admin-avatar">{initialFor(entry.name)}</div>
                  <div className="admin-reg-main">
                    <div className="admin-reg-name">{entry.name}</div>
                    <div className="admin-reg-date">Registered {formatDate(entry.created_at)}</div>
                  </div>
                  <Badge variant={entry.role === 'admin' ? 'admin' : 'neutral'}>
                    {entry.role === 'admin' ? 'Administrator' : 'User'}
                  </Badge>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={<Users size={22} />}
              title="No registrations yet"
              text="New accounts will appear here as users sign up."
            />
          )}
        </Card>

        <Card
          title="System status"
          subtitle={health ? `Checked ${formatDateTime(health.timestamp)}` : 'Live checks'}
        >
          <div className="admin-status-list">
            <StatusRow
              icon={<Database size={15} />}
              label="Database"
              detail={
                health
                  ? `${health.database.type}${health.database.size ? ` • ${health.database.size}` : ''}`
                  : 'Waiting for the health check'
              }
              tone={dbTone}
              value={dbLabel}
            />
            <StatusRow
              icon={<Server size={15} />}
              label="Backend"
              detail={
                health
                  ? `Node ${health.backend.nodeVersion} • ${health.backend.env}`
                  : 'Waiting for the health check'
              }
              tone={backendTone}
              value={backendLabel}
            />
            <StatusRow
              icon={<Sparkles size={15} />}
              label="AI service"
              detail={health ? `${displayProvider} • ${health.ai.model}` : 'Waiting for the health check'}
              tone={aiTone}
              value={aiLabel}
            />
          </div>
          <p className="admin-note">Status is read live from the admin health endpoint.</p>
        </Card>
      </div>
    </>
  );

  const usersTab = (
    <Card
      title="User Management"
      subtitle={`${users.length} registered account${users.length === 1 ? '' : 's'}`}
      action={
        <div className="admin-toolbar">
          <div className="admin-search">
            <Search size={14} />
            <input
              value={userQuery}
              onChange={(event) => setUserQuery(event.target.value)}
              placeholder="Search users..."
              aria-label="Search users"
            />
          </div>
        </div>
      }
    >
      {filteredUsers.length > 0 ? (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Role</th>
                <th>Status</th>
                <th>Registered</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.map((entry) => (
                <tr key={entry.id}>
                  <td data-label="User">
                    <div className="admin-user-cell">
                      <div className="admin-avatar">{initialFor(entry.name)}</div>
                      <div>
                        <div className="admin-user-name">
                          {entry.name}
                          {entry.id === user?.id ? ' (you)' : ''}
                        </div>
                        <div className="admin-user-email">{entry.email}</div>
                      </div>
                    </div>
                  </td>
                  <td data-label="Role">
                    <Badge variant={entry.role === 'admin' ? 'admin' : 'neutral'}>
                      {entry.role === 'admin' ? 'Administrator' : 'User'}
                    </Badge>
                  </td>
                  <td data-label="Status">
                    <Badge variant="income">Active</Badge>
                  </td>
                  <td data-label="Registered" className="admin-date-cell">
                    {formatDate(entry.created_at)}
                  </td>
                  <td data-label="Actions">
                    <div className="admin-actions-cell">
                      {entry.id === user?.id ? (
                        <span className="admin-note" style={{ marginTop: 0 }}>
                          Current session
                        </span>
                      ) : (
                        <>
                          <Button
                            size="sm"
                            variant="ghost"
                            icon={
                              entry.role === 'admin' ? (
                                <ArrowDownCircle size={14} />
                              ) : (
                                <ArrowUpCircle size={14} />
                              )
                            }
                            onClick={() =>
                              setRoleConfirm({
                                user: entry,
                                action: entry.role === 'admin' ? 'demote' : 'promote',
                              })
                            }
                          >
                            {entry.role === 'admin' ? 'Make user' : 'Make admin'}
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            icon={<Trash2 size={14} />}
                            style={{ color: 'var(--expense-color)' }}
                            onClick={() => setDeleteUserTarget(entry)}
                          >
                            Delete
                          </Button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState
          icon={<Search size={22} />}
          title="No matching users"
          text="Try a different name or email address."
        />
      )}
      <p className="admin-note">
        Account suspension is not supported by the current database schema. Registered accounts are
        shown as active.
      </p>
    </Card>
  );

  const categoriesTab = (
    <Card
      title="System Categories"
      subtitle="Default categories available to every account"
      action={
        <Button size="sm" icon={<Plus size={14} />} onClick={openCreateCategory}>
          Add category
        </Button>
      }
    >
      <div className="admin-toolbar" style={{ marginBottom: '14px' }}>
        <select
          className="admin-select"
          value={categoryFilter}
          onChange={(event) =>
            setCategoryFilter(event.target.value as 'all' | 'income' | 'expense')
          }
          aria-label="Filter categories by type"
        >
          <option value="all">All categories</option>
          <option value="income">Income</option>
          <option value="expense">Expense</option>
        </select>
      </div>

      {filteredCategories.length > 0 ? (
        <div className="admin-category-grid">
          {filteredCategories.map((category) => (
            <div className="admin-category" key={category.id}>
              <div className="admin-category-main">
                <div className="admin-category-icon">
                  <CategoryIcon name={category.icon} size={16} color={category.color} />
                </div>
                <div>
                  <div className="admin-category-name">{category.name}</div>
                  <div className="admin-category-meta">
                    {category.type === 'income' ? 'Income' : 'Expense'} • System
                  </div>
                </div>
              </div>
              <div className="admin-category-actions">
                <Button
                  variant="ghost"
                  size="sm"
                  icon={<Pencil size={14} />}
                  aria-label={`Edit ${category.name}`}
                  onClick={() => openEditCategory(category)}
                />
                <Button
                  variant="ghost"
                  size="sm"
                  icon={<Trash2 size={14} />}
                  style={{ color: 'var(--expense-color)' }}
                  aria-label={`Delete ${category.name}`}
                  onClick={() => setDeleteCategoryTarget(category)}
                />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={<Tags size={22} />}
          title="No categories in this filter"
          text="Choose another type or add a new system category."
        />
      )}
      <p className="admin-note">
        Only shared system categories are listed. User-created categories remain private to their
        owners.
      </p>
    </Card>
  );

  const aiTab = (
    <Card
      title="AI Configuration"
      subtitle="Provider status and safe connectivity testing"
      action={
        <Button
          variant="secondary"
          size="sm"
          icon={<RefreshCw size={14} />}
          onClick={loadAll}
          loading={loading}
        >
          Refresh status
        </Button>
      }
    >
      <div className="admin-detail-list">
        <DetailRow label="Provider" value={displayProvider} />
        <DetailRow label="Model" value={health?.ai.model || '—'} />
        <DetailRow
          label="API key"
          value={
            health?.ai.hasKey
              ? 'Configured on server'
              : health?.ai.provider === 'mock'
                ? 'Not required for mock provider'
                : 'Not configured'
          }
        />
        <DetailRow label="Availability" value={aiLabel} />
      </div>

      {health?.ai.error && (
        <div className="admin-inline-error">
          <AlertTriangle size={15} />
          <span>{health.ai.error}</span>
        </div>
      )}

      <div className="admin-ai-test">
        <Button onClick={testAI} loading={aiTesting} icon={<Sparkles size={15} />}>
          Test connection
        </Button>
      </div>

      {aiTest && (
        <div className={aiTest.connected ? 'admin-inline-success' : 'admin-inline-error'}>
          {aiTest.connected ? <CheckCircle2 size={15} /> : <XCircle size={15} />}
          <span>
            {aiTest.connected
              ? `Connected via ${aiTest.provider || displayProvider}${
                  typeof aiTest.latencyMs === 'number' ? ` in ${aiTest.latencyMs} ms` : ''
                }.`
              : aiTest.message || 'The AI service could not be reached.'}
            {!aiTest.connected && aiTest.code ? ` (${aiTest.code})` : ''}
          </span>
        </div>
      )}

      <p className="admin-note">
        The test sends a short prompt directly to the configured provider. It never sends user
        transactions, balances, bank accounts, or other financial records.
      </p>
    </Card>
  );

  const systemTab = (
    <>
      <Card
        title="System Health"
        subtitle={health ? `Latest check ${formatDateTime(health.timestamp)}` : 'No health response'}
        action={
          <Button
            variant="secondary"
            size="sm"
            icon={<RefreshCw size={14} />}
            onClick={loadAll}
            loading={loading}
          >
            Check again
          </Button>
        }
      >
        <div className="admin-health-grid">
          <div>
            <div className="admin-status-label">
              <Server size={15} /> Backend
            </div>
            <div className="admin-health-value" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span className={`status-dot ${backendTone}`} />
              {backendLabel}
            </div>
            <div className="admin-health-meta">
              <DetailRow label="Environment" value={health?.backend.env || '—'} />
              <DetailRow label="Node" value={health?.backend.nodeVersion || '—'} />
              <DetailRow
                label="Uptime"
                value={health ? formatUptime(health.backend.uptimeSeconds) : '—'}
              />
            </div>
          </div>
          <div>
            <div className="admin-status-label">
              <Database size={15} /> Database
            </div>
            <div className="admin-health-value" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span className={`status-dot ${dbTone}`} />
              {dbLabel}
            </div>
            <div className="admin-health-meta">
              <DetailRow label="Engine" value={health?.database.type || '—'} />
              <DetailRow label="File" value={health?.database.path || '—'} />
              <DetailRow label="Size" value={health?.database.size || '—'} />
            </div>
          </div>
          <div>
            <div className="admin-status-label">
              <Sparkles size={15} /> AI service
            </div>
            <div className="admin-health-value" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span className={`status-dot ${aiTone}`} />
              {aiLabel}
            </div>
            <div className="admin-health-meta">
              <DetailRow label="Provider" value={displayProvider} />
              <DetailRow label="Model" value={health?.ai.model || '—'} />
              <DetailRow label="API key" value={health?.ai.hasKey ? 'Configured' : 'Not configured'} />
            </div>
          </div>
        </div>
        <p className="admin-note">
          Overall status: <strong>{overallLabel}</strong>. Backend availability is confirmed by this
          health response; database status is checked with a live query.
        </p>
      </Card>
    </>
  );

  const auditTab = (
    <>
      <Card title="Security & Audit Logs" subtitle="Available security events">
        {audit && audit.logs.length > 0 ? (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Action</th>
                  <th>Account</th>
                  <th>Time</th>
                </tr>
              </thead>
              <tbody>
                {audit.logs.map((entry) => (
                  <tr key={entry.id}>
                    <td data-label="Action">{entry.action}</td>
                    <td data-label="Account">{entry.user || '—'}</td>
                    <td data-label="Time" className="admin-date-cell">
                      {formatDateTime(entry.timestamp)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            icon={<ShieldCheck size={22} />}
            title="No audit events available"
            text={
              audit?.note ||
              'Audit-log storage is not part of the current database schema, so no events can be listed yet.'
            }
          />
        )}
      </Card>

      <Card title="Active safeguards" subtitle="Implemented in the current server">
        <div className="admin-status-list">
          <StatusRow
            icon={<ShieldCheck size={15} />}
            label="Server-side admin authorization"
            detail="Every admin API route requires an authenticated administrator."
            tone="good"
            value="Enabled"
          />
          <StatusRow
            icon={<Lock size={15} />}
            label="Password hashing"
            detail="Passwords are stored as bcrypt hashes, never in plain text."
            tone="good"
            value="Enabled"
          />
          <StatusRow
            icon={<Lock size={15} />}
            label="Server-side secrets"
            detail="API keys and credentials are never returned to the browser."
            tone="good"
            value="Enabled"
          />
          <StatusRow
            icon={<Sparkles size={15} />}
            label="Financial data isolation"
            detail="The AI connection test sends no transactions, balances, or account data."
            tone="good"
            value="Enforced"
          />
        </div>
      </Card>
    </>
  );

  const settingsTab = (
    <div className="admin-settings-grid">
      <Card title="Administrator account" subtitle="Signed-in session">
        <div className="admin-detail-list">
          <DetailRow label="Name" value={user?.name || '—'} />
          <DetailRow label="Email" value={user?.email || '—'} />
          <DetailRow label="Role" value="Administrator" />
          <DetailRow label="Member since" value={user?.created_at ? formatDate(user.created_at) : '—'} />
        </div>
      </Card>

      <Card title="Appearance" subtitle="Theme preference">
        <div className="admin-toolbar" style={{ justifyContent: 'space-between' }}>
          <div>
            <div className="admin-status-label">
              {theme === 'dark' ? <Moon size={15} /> : <Sun size={15} />}
              {theme === 'dark' ? 'Dark theme' : 'Light theme'}
            </div>
            <div className="admin-status-detail">Your preference is stored on this device.</div>
          </div>
          <Button variant="secondary" size="sm" onClick={toggleTheme}>
            Switch to {theme === 'dark' ? 'light' : 'dark'}
          </Button>
        </div>
      </Card>

      <Card title="Change password" subtitle="Update the administrator password">
        <form className="admin-form" onSubmit={savePassword}>
          <Input
            label="Current password"
            type="password"
            value={currentPassword}
            onChange={(event) => setCurrentPassword(event.target.value)}
            autoComplete="current-password"
            required
          />
          <Input
            label="New password"
            type="password"
            value={newPassword}
            onChange={(event) => setNewPassword(event.target.value)}
            helperText="At least 6 characters."
            autoComplete="new-password"
            required
          />
          <Input
            label="Confirm new password"
            type="password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            autoComplete="new-password"
            required
          />
          {passwordError && (
            <div className="admin-inline-error" style={{ marginTop: 0 }}>
              <AlertTriangle size={15} />
              <span>{passwordError}</span>
            </div>
          )}
          {passwordSuccess && (
            <div className="admin-inline-success" style={{ marginTop: 0 }}>
              <CheckCircle2 size={15} />
              <span>{passwordSuccess}</span>
            </div>
          )}
          <div className="admin-form-actions">
            <Button type="submit" loading={passwordSaving}>
              Update password
            </Button>
          </div>
        </form>
      </Card>

      <Card title="Session security" subtitle="Server-enforced access">
        <div className="admin-status-list">
          <StatusRow
            icon={<ShieldCheck size={15} />}
            label="Role verification"
            detail="Admin routes re-check the current database role on every request."
            tone="good"
            value="Enforced"
          />
          <StatusRow
            icon={<Lock size={15} />}
            label="Token handling"
            detail="The session token stays in the browser and is sent with API requests."
            tone="good"
            value="Active"
          />
        </div>
        <p className="admin-note">
          Use Settings → Profile in the main app to update your display name or currency.
        </p>
      </Card>
    </div>
  );

  const feedbackTab = (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div className="admin-stat-grid">
        <MetricCard
          label="Total Submissions"
          value={feedbacks.length.toLocaleString()}
          hint="All user feedback"
          icon={<MessageSquarePlus size={18} />}
        />
        <MetricCard
          label="Pending Review"
          value={feedbacks.filter((f) => f.status === 'pending').length.toLocaleString()}
          hint="Awaiting admin action"
          icon={<Clock size={18} />}
        />
        <MetricCard
          label="Resolved / Addressed"
          value={feedbacks.filter((f) => f.status === 'resolved').length.toLocaleString()}
          hint="Completed items"
          icon={<CheckCircle2 size={18} />}
        />
        <MetricCard
          label="Bug Reports"
          value={feedbacks.filter((f) => f.type === 'bug').length.toLocaleString()}
          hint="Reported bugs"
          icon={<Bug size={18} />}
        />
      </div>

      <Card
        title="Feedback Monitoring"
        subtitle={`${feedbacks.length} submission${feedbacks.length === 1 ? '' : 's'}`}
        action={
          <div className="admin-toolbar" style={{ flexWrap: 'wrap', gap: '8px' }}>
            <div className="admin-search" style={{ minWidth: '180px' }}>
              <Search size={14} />
              <input
                value={feedbackSearch}
                onChange={(e) => setFeedbackSearch(e.target.value)}
                placeholder="Search feedback..."
                aria-label="Search feedback"
              />
            </div>
            <select
              className="admin-select"
              value={feedbackTypeFilter}
              onChange={(e) => setFeedbackTypeFilter(e.target.value as any)}
              aria-label="Filter by type"
            >
              <option value="all">All Categories</option>
              <option value="general">General</option>
              <option value="bug">Bug Reports</option>
              <option value="feature">Feature Requests</option>
              <option value="improvement">Improvements</option>
            </select>
            <select
              className="admin-select"
              value={feedbackStatusFilter}
              onChange={(e) => setFeedbackStatusFilter(e.target.value as any)}
              aria-label="Filter by status"
            >
              <option value="all">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="reviewed">In Review</option>
              <option value="resolved">Resolved</option>
            </select>
            <Button variant="secondary" size="sm" onClick={loadFeedbacks} loading={feedbackLoading} icon={<RefreshCw size={13} />}>
              Refresh
            </Button>
          </div>
        }
      >
        {feedbacks.length > 0 ? (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Category</th>
                  <th>Rating</th>
                  <th>Message</th>
                  <th>Status</th>
                  <th>Submitted</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {feedbacks.map((item) => (
                  <tr key={item.id}>
                    <td data-label="User">
                      <div className="admin-user-cell">
                        <div className="admin-avatar">{initialFor(item.user_name || 'User')}</div>
                        <div>
                          <div className="admin-user-name">{item.user_name || 'Anonymous User'}</div>
                          <div className="admin-user-email">{item.user_email || '—'}</div>
                        </div>
                      </div>
                    </td>
                    <td data-label="Category">
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '13px', textTransform: 'capitalize' }}>
                        {item.type === 'bug' && <Bug size={14} style={{ color: '#ef4444' }} />}
                        {item.type === 'feature' && <Lightbulb size={14} style={{ color: '#f59e0b' }} />}
                        {item.type === 'improvement' && <TrendingUp size={14} style={{ color: '#3b82f6' }} />}
                        {item.type === 'general' && <MessageCircle size={14} style={{ color: '#10b981' }} />}
                        <span>{item.type}</span>
                      </span>
                    </td>
                    <td data-label="Rating">
                      {item.rating ? (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: '#f59e0b', fontSize: '12px' }}>
                          <Star size={13} fill="#f59e0b" />
                          <span>{item.rating}/5</span>
                        </span>
                      ) : (
                        <span style={{ color: 'var(--text-dim)', fontSize: '12px' }}>—</span>
                      )}
                    </td>
                    <td data-label="Message" style={{ maxWidth: '280px' }}>
                      <div style={{ fontSize: '13px', color: 'var(--text-main)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={item.message}>
                        {item.message}
                      </div>
                      {item.admin_notes && (
                        <div style={{ fontSize: '11px', color: 'var(--ai-primary)', marginTop: '2px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <span>Note: {item.admin_notes}</span>
                        </div>
                      )}
                    </td>
                    <td data-label="Status">
                      {item.status === 'resolved' ? (
                        <Badge variant="income">Resolved</Badge>
                      ) : item.status === 'reviewed' ? (
                        <Badge variant="ai">In Review</Badge>
                      ) : (
                        <Badge variant="warning">Pending</Badge>
                      )}
                    </td>
                    <td data-label="Submitted">
                      <span style={{ fontSize: '12px', color: 'var(--text-dim)' }}>
                        {formatDate(item.created_at)}
                      </span>
                    </td>
                    <td data-label="Actions" style={{ textAlign: 'right' }}>
                      <div className="admin-actions">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => handleOpenFeedbackModal(item)}
                          title="Review & Respond"
                        >
                          Review
                        </Button>
                        <button
                          type="button"
                          className="admin-icon-button danger"
                          onClick={() => setDeleteFeedbackTarget(item)}
                          title="Delete feedback"
                          aria-label={`Delete feedback from ${item.user_name || 'user'}`}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="admin-empty">
            <MessageSquarePlus size={24} className="admin-empty-icon" />
            <h3 className="admin-empty-title">No feedback found</h3>
            <p className="admin-empty-text">
              {feedbackSearch || feedbackStatusFilter !== 'all' || feedbackTypeFilter !== 'all'
                ? 'Try adjusting your filters or search query.'
                : 'Users have not submitted any feedback yet.'}
            </p>
          </div>
        )}
      </Card>
    </div>
  );

  const tabContent: Record<AdminTab, React.ReactNode> = {
    overview: overviewTab,
    users: usersTab,
    categories: categoriesTab,
    feedback: feedbackTab,
    ai: aiTab,
    system: systemTab,
    audit: auditTab,
    settings: settingsTab,
  };

  return (
    <div className="admin-shell">
      <main className="admin-main">
        <div className="admin-header">
          <div>
            <h1 className="admin-title">Admin Portal</h1>
            <p className="admin-subtitle">
              Manage users, categories, AI configuration, and system health.
            </p>
          </div>
          <div className="admin-header-actions">
            <Button
              variant="secondary"
              size="sm"
              icon={<RefreshCw size={14} />}
              onClick={loadAll}
              loading={loading}
            >
              Refresh
            </Button>
          </div>
        </div>

        <div className="admin-mobile-tabs" role="tablist" aria-label="Admin sections">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={tab === item.id}
                className={`admin-mobile-tab ${tab === item.id ? 'active' : ''}`}
                onClick={() => setTab(item.id)}
              >
                <Icon size={14} />
                {item.label}
              </button>
            );
          })}
        </div>

        {flash && (
          <div className={`admin-flash ${flash.kind}`} role="status">
            {flash.kind === 'success' ? <CheckCircle2 size={16} /> : <AlertTriangle size={16} />}
            <span>{flash.message}</span>
          </div>
        )}

        {error && (
          <div className="admin-flash error" role="alert">
            <AlertTriangle size={16} />
            <span>{error}</span>
          </div>
        )}

        {tabContent[tab]}
      </main>

      <Modal
        isOpen={categoryModalOpen}
        onClose={() => setCategoryModalOpen(false)}
        title={editingCategory ? 'Edit Category' : 'Add Category'}
      >
        <form className="admin-form" onSubmit={saveCategory}>
          <Input
            label="Category name"
            value={categoryName}
            onChange={(event) => setCategoryName(event.target.value)}
            placeholder="e.g. Utilities"
            required
          />
          <div className="admin-form-grid">
            <div className="admin-field">
              <label htmlFor="admin-category-type">Type</label>
              <select
                id="admin-category-type"
                value={categoryType}
                onChange={(event) => setCategoryType(event.target.value as 'income' | 'expense')}
                disabled={Boolean(editingCategory)}
              >
                <option value="expense">Expense</option>
                <option value="income">Income</option>
              </select>
            </div>
            <Input
              label="Icon"
              value={categoryIcon}
              onChange={(event) => setCategoryIcon(event.target.value)}
              placeholder="Tag"
              helperText="Examples: Utensils, Home, Tag"
            />
          </div>
          <div className="admin-field">
            <label htmlFor="admin-category-color">Color</label>
            <div className="admin-color-row">
              <input
                id="admin-category-color"
                type="color"
                value={categoryColor}
                onChange={(event) => setCategoryColor(event.target.value)}
                style={{
                  width: '42px',
                  height: '34px',
                  padding: '2px',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-input)',
                  cursor: 'pointer',
                }}
              />
              <Input
                aria-label="Category color hex value"
                value={categoryColor}
                onChange={(event) => setCategoryColor(event.target.value)}
              />
              <span className="admin-color-swatch" style={{ background: categoryColor }} />
            </div>
          </div>
          {categoryError && (
            <div className="admin-inline-error" style={{ marginTop: 0 }}>
              <AlertTriangle size={15} />
              <span>{categoryError}</span>
            </div>
          )}
          <div className="admin-form-actions">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setCategoryModalOpen(false)}
              disabled={categorySaving}
            >
              Cancel
            </Button>
            <Button type="submit" loading={categorySaving}>
              {editingCategory ? 'Save changes' : 'Create category'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(roleConfirm)}
        onClose={() => setRoleConfirm(null)}
        onConfirm={performRoleChange}
        title={
          roleConfirm?.action === 'promote'
            ? 'Promote to administrator?'
            : 'Remove administrator access?'
        }
        message={
          roleConfirm
            ? roleConfirm.action === 'promote'
              ? `${roleConfirm.user.name} will be able to access the admin portal and manage system settings.`
              : `${roleConfirm.user.name} will lose access to the admin portal.`
            : ''
        }
        confirmText={roleConfirm?.action === 'promote' ? 'Promote' : 'Remove access'}
        danger={roleConfirm?.action === 'demote'}
        loading={loading}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteUserTarget)}
        onClose={() => setDeleteUserTarget(null)}
        onConfirm={performDeleteUser}
        title="Delete user account?"
        message={
          deleteUserTarget
            ? `${deleteUserTarget.name}'s account and personal financial data will be permanently deleted. This cannot be undone.`
            : ''
        }
        confirmText="Delete account"
        loading={loading}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteCategoryTarget)}
        onClose={() => setDeleteCategoryTarget(null)}
        onConfirm={performDeleteCategory}
        title="Delete category?"
        message={
          deleteCategoryTarget
            ? `${deleteCategoryTarget.name} will be removed from the shared system categories. Categories still used by transactions may not be deletable.`
            : ''
        }
        confirmText="Delete category"
        loading={loading}
      />

      <Modal
        isOpen={Boolean(selectedFeedback)}
        onClose={() => setSelectedFeedback(null)}
        title="Review User Feedback"
      >
        {selectedFeedback && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', paddingBottom: '12px', borderBottom: '1px solid var(--border-subtle)' }}>
              <div>
                <div style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-main)' }}>
                  {selectedFeedback.user_name || 'User'}
                </div>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                  {selectedFeedback.user_email || '—'} • {formatDate(selectedFeedback.created_at)}
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '12px', textTransform: 'capitalize', color: 'var(--text-muted)' }}>
                  {selectedFeedback.type}
                </span>
                {selectedFeedback.rating && (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', color: '#f59e0b', fontSize: '12px', fontWeight: 600 }}>
                    <Star size={13} fill="#f59e0b" />
                    <span>{selectedFeedback.rating}/5</span>
                  </span>
                )}
              </div>
            </div>

            <div>
              <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                User Message
              </label>
              <div
                style={{
                  marginTop: '6px',
                  padding: '12px 14px',
                  borderRadius: 'var(--radius-sm)',
                  backgroundColor: 'var(--bg-card-hover)',
                  border: '1px solid var(--border-subtle)',
                  color: 'var(--text-main)',
                  fontSize: '13px',
                  lineHeight: 1.6,
                  whiteSpace: 'pre-wrap',
                }}
              >
                {selectedFeedback.message}
              </div>
            </div>

            <div>
              <label htmlFor="admin-feedback-status" style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '6px' }}>
                Update Status
              </label>
              <select
                id="admin-feedback-status"
                className="admin-select"
                style={{ width: '100%', height: '38px', padding: '0 10px' }}
                value={editStatus}
                onChange={(e) => setEditStatus(e.target.value as FeedbackStatus)}
              >
                <option value="pending">Pending (Awaiting Action)</option>
                <option value="reviewed">In Review (Investigating)</option>
                <option value="resolved">Resolved (Addressed)</option>
              </select>
            </div>

            <div>
              <label htmlFor="admin-feedback-notes" style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '6px' }}>
                Admin Notes / Action Taken (Visible to user)
              </label>
              <textarea
                id="admin-feedback-notes"
                rows={3}
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--border-subtle)',
                  backgroundColor: 'var(--bg-input)',
                  color: 'var(--text-main)',
                  fontSize: '13px',
                  lineHeight: 1.5,
                  resize: 'vertical',
                  boxSizing: 'border-box',
                }}
                placeholder="e.g. Fixed in release v1.4, or We are working on this feature."
                value={editAdminNotes}
                onChange={(e) => setEditAdminNotes(e.target.value)}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '8px' }}>
              <Button variant="secondary" onClick={() => setSelectedFeedback(null)}>
                Cancel
              </Button>
              <Button variant="primary" loading={savingFeedback} onClick={handleSaveFeedbackStatus}>
                Save Changes
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteFeedbackTarget)}
        onClose={() => setDeleteFeedbackTarget(null)}
        onConfirm={performDeleteFeedback}
        title="Delete user feedback?"
        message={
          deleteFeedbackTarget
            ? `Are you sure you want to delete this feedback from "${deleteFeedbackTarget.user_name || 'User'}"? This action cannot be undone.`
            : ''
        }
        confirmText="Delete feedback"
        danger
      />
    </div>
  );
};
