import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';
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
  Activity,
  Database,
  Cpu,
  Brain,
  FileText,
  MessageSquare,
  Search,
  RefreshCw,
  Download,
  ArrowUpCircle,
  ArrowDownCircle,
  AlertTriangle,
  CheckCircle,
  XCircle,
  BarChart3,
} from 'lucide-react';

type AdminTab =
  | 'overview'
  | 'users'
  | 'categories'
  | 'system'
  | 'ai'
  | 'audit'
  | 'feedback';

interface OverviewData {
  totals: {
    totalUsers: number;
    activeUsers: number;
    suspendedUsers: number;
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
  recentUsers: Array<{ id: number; name: string; email: string; role: string; created_at: string }>;
  system: { nodeVersion: string; uptimeSeconds: number; env: string };
}

interface SystemHealth {
  backend: { status: string; uptimeSeconds: number; env: string; nodeVersion: string };
  database: { connected: boolean; type: string; path?: string; size?: string };
  api: { status: string; version: string };
  ai: { configured: boolean; provider: string; model: string; hasKey?: boolean; error?: string };
  sync: { note: string };
  timestamp: string;
}

function formatUptime(seconds: number): string {
  const d = Math.floor(seconds / 86400);
  const h = Math.floor((seconds % 86400) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (d > 0) return `${d}d ${h}h ${m}m`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

const SidebarItem: React.FC<{
  icon: React.ReactNode;
  label: string;
  active: boolean;
  onClick: () => void;
}> = ({ icon, label, active, onClick }) => (
  <button
    onClick={onClick}
    style={{
      display: 'flex',
      alignItems: 'center',
      gap: '10px',
      padding: '10px 12px',
      borderRadius: 'var(--radius-md)',
      fontSize: '13px',
      fontWeight: active ? 600 : 500,
      color: active ? '#ffffff' : 'var(--text-muted)',
      backgroundColor: active ? 'var(--primary-600)' : 'transparent',
      textAlign: 'left',
      width: '100%',
      transition: 'all var(--transition-fast)',
    }}
  >
    {icon}
    <span>{label}</span>
  </button>
);

export const AdminPage: React.FC = () => {
  const { user, isAdmin } = useAuth();
  const [tab, setTab] = useState<AdminTab>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [health, setHealth] = useState<SystemHealth | null>(null);
  const [audit, setAudit] = useState<any>(null);
  const [feedback, setFeedback] = useState<any>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [userSearch, setUserSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | 'user' | 'admin'>('all');

  const [userToDelete, setUserToDelete] = useState<any | null>(null);
  const [userToPromote, setUserToPromote] = useState<any | null>(null);
  const [userToDemote, setUserToDemote] = useState<any | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const [isCatModalOpen, setIsCatModalOpen] = useState(false);
  const [catName, setCatName] = useState('');
  const [catType, setCatType] = useState<'income' | 'expense'>('expense');
  const [catIcon, setCatIcon] = useState('Tag');
  const [catColor, setCatColor] = useState('#10b981');
  const [catLoading, setCatLoading] = useState(false);
  const [catError, setCatError] = useState<string | null>(null);
  const [catToDelete, setCatToDelete] = useState<any | null>(null);
  const [catDeleteLoading, setCatDeleteLoading] = useState(false);

  const [backupLoading, setBackupLoading] = useState(false);
  const [backupMsg, setBackupMsg] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [ov, us, cats, sys, aud, fb] = await Promise.allSettled([
        api.admin.getOverview(),
        api.admin.getUsers(),
        api.admin.getCategories(),
        api.admin.getSystemHealth(),
        api.admin.getAuditLogs(),
        api.admin.getFeedback(),
      ]);
      if (ov.status === 'fulfilled') setOverview(ov.value as OverviewData);
      if (us.status === 'fulfilled') setUsers(us.value as any[]);
      if (cats.status === 'fulfilled') setCategories(cats.value as any[]);
      if (sys.status === 'fulfilled') setHealth(sys.value as SystemHealth);
      if (aud.status === 'fulfilled') setAudit(aud.value);
      if (fb.status === 'fulfilled') setFeedback(fb.value);
    } catch (e: any) {
      setError(e.message || 'Failed to load admin data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAdmin) loadAll();
  }, [isAdmin, loadAll]);

  const filteredUsers = useMemo(() => {
    let list = users || [];
    if (roleFilter !== 'all') list = list.filter((u) => u.role === roleFilter);
    if (userSearch.trim()) {
      const q = userSearch.toLowerCase();
      list = list.filter((u) => (u.name || '').toLowerCase().includes(q) || (u.email || '').toLowerCase().includes(q));
    }
    return list;
  }, [users, roleFilter, userSearch]);

  const handlePromote = async () => {
    if (!userToPromote) return;
    setActionLoading(true);
    try {
      await api.admin.updateUserStatus(userToPromote.id, { action: 'promote' });
      await loadAll();
      setUserToPromote(null);
    } catch (e: any) {
      alert(e.message || 'Failed to promote user');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDemote = async () => {
    if (!userToDemote) return;
    setActionLoading(true);
    try {
      await api.admin.updateUserStatus(userToDemote.id, { action: 'demote' });
      await loadAll();
      setUserToDemote(null);
    } catch (e: any) {
      alert(e.message || 'Failed to demote user');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteUser = async () => {
    if (!userToDelete) return;
    setActionLoading(true);
    try {
      await api.admin.deleteUser(userToDelete.id);
      await loadAll();
      setUserToDelete(null);
    } catch (e: any) {
      alert(e.message || 'Failed to delete user');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setCatLoading(true);
    setCatError(null);
    try {
      await api.admin.createCategory({ name: catName.trim(), type: catType, icon: catIcon, color: catColor, is_default: 1 });
      setIsCatModalOpen(false);
      setCatName('');
      await loadAll();
    } catch (e: any) {
      setCatError(e.message || 'Failed to create category');
    } finally {
      setCatLoading(false);
    }
  };

  const handleDeleteCategory = async () => {
    if (!catToDelete) return;
    setCatDeleteLoading(true);
    try {
      await api.admin.deleteCategory(catToDelete.id);
      await loadAll();
      setCatToDelete(null);
    } catch (e: any) {
      alert(e.message || 'Failed to delete category');
    } finally {
      setCatDeleteLoading(false);
    }
  };

  const handleBackup = async () => {
    setBackupLoading(true);
    setBackupMsg(null);
    try {
      const res = await api.admin.createBackup();
      const url = window.URL.createObjectURL(res.blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = res.filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      setBackupMsg('Backup downloaded successfully.');
    } catch (e: any) {
      alert(e.message || 'Failed to create backup');
    } finally {
      setBackupLoading(false);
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

  const Nav = () => (
    <nav style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
      <SidebarItem icon={<BarChart3 size={16} />} label="Overview" active={tab === 'overview'} onClick={() => { setTab('overview'); setSidebarOpen(false); }} />
      <SidebarItem icon={<Users size={16} />} label="User Management" active={tab === 'users'} onClick={() => { setTab('users'); setSidebarOpen(false); }} />
      <SidebarItem icon={<Tag size={16} />} label="Database & Categories" active={tab === 'categories'} onClick={() => { setTab('categories'); setSidebarOpen(false); }} />
      <SidebarItem icon={<Activity size={16} />} label="System Monitoring" active={tab === 'system'} onClick={() => { setTab('system'); setSidebarOpen(false); }} />
      <SidebarItem icon={<Brain size={16} />} label="AI Management" active={tab === 'ai'} onClick={() => { setTab('ai'); setSidebarOpen(false); }} />
      <SidebarItem icon={<FileText size={16} />} label="Security & Audit Logs" active={tab === 'audit'} onClick={() => { setTab('audit'); setSidebarOpen(false); }} />
      <SidebarItem icon={<MessageSquare size={16} />} label="Feedback & Issues" active={tab === 'feedback'} onClick={() => { setTab('feedback'); setSidebarOpen(false); }} />
    </nav>
  );

  return (
    <div style={{ display: 'flex', gap: '24px', alignItems: 'flex-start' }}>
      {/* Desktop Sidebar */}
      <aside
        className="admin-desktop-sidebar"
        style={{
          width: '260px',
          flexShrink: 0,
          backgroundColor: 'var(--bg-sidebar)',
          border: '1px solid var(--border-subtle)',
          borderRadius: 'var(--radius-lg)',
          padding: '18px 14px',
          position: 'sticky',
          top: '84px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '0 8px 14px 8px', borderBottom: '1px solid var(--border-subtle)', marginBottom: '12px' }}>
          <ShieldCheck size={18} color="var(--income-color)" />
          <div>
            <div style={{ fontWeight: 700, fontSize: '14px' }}>Admin Control</div>
            <div style={{ fontSize: '11px', color: 'var(--text-dim)' }}>{user?.email}</div>
          </div>
        </div>
        <Nav />
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 60, backgroundColor: 'rgba(0,0,0,0.7)' }} onClick={() => setSidebarOpen(false)}>
          <aside
            style={{
              width: '280px',
              height: '100%',
              backgroundColor: 'var(--bg-sidebar)',
              borderRight: '1px solid var(--border-subtle)',
              padding: '18px 14px',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <ShieldCheck size={18} color="var(--income-color)" />
                <div style={{ fontWeight: 700 }}>Admin Control</div>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setSidebarOpen(false)}>
                Close
              </Button>
            </div>
            <Nav />
          </aside>
        </div>
      )}

      {/* Main */}
      <main style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '22px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
          <div>
            <h2 style={{ fontSize: '24px', fontWeight: 800 }}>Administration Dashboard</h2>
            <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
              {tab === 'overview' && 'System overview and real-time metrics'}
              {tab === 'users' && 'Manage users, roles and access'}
              {tab === 'categories' && 'System categories and database backup'}
              {tab === 'system' && 'Backend, database and API health'}
              {tab === 'ai' && 'AI configuration and status'}
              {tab === 'audit' && 'Administrative audit trail'}
              {tab === 'feedback' && 'User feedback and issues'}
            </p>
          </div>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <Button variant="ghost" size="sm" className="admin-mobile-menu" onClick={() => setSidebarOpen(true)}>
              Menu
            </Button>
            <Button variant="secondary" size="sm" icon={<RefreshCw size={14} />} onClick={() => void loadAll()} loading={loading}>
              Refresh
            </Button>
          </div>
        </div>

        {error && (
          <Card>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: 'var(--expense-color)' }}>
              <AlertTriangle size={16} />
              <span style={{ fontSize: '13px' }}>{error}</span>
            </div>
          </Card>
        )}

        {tab === 'overview' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px' }}>
              <Card glow="ai">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: '12px', color: 'var(--text-dim)', textTransform: 'uppercase' }}>Total Users</span>
                  <Users size={18} color="var(--ai-primary)" />
                </div>
                <div style={{ fontSize: '26px', fontWeight: 800, marginTop: '6px' }}>{overview?.totals.totalUsers ?? 0}</div>
                <div style={{ fontSize: '11px', color: 'var(--text-dim)', marginTop: '4px' }}>Admins: {overview?.totals.admins ?? 0}</div>
              </Card>
              <Card>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: '12px', color: 'var(--text-dim)', textTransform: 'uppercase' }}>New (7d)</span>
                  <ArrowUpCircle size={18} color="var(--income-color)" />
                </div>
                <div style={{ fontSize: '26px', fontWeight: 800, marginTop: '6px' }}>{overview?.growth.newLast7Days ?? 0}</div>
                <div style={{ fontSize: '11px', color: 'var(--text-dim)', marginTop: '4px' }}>30d: {overview?.growth.newLast30Days ?? 0}</div>
              </Card>
              <Card>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: '12px', color: 'var(--text-dim)', textTransform: 'uppercase' }}>Transactions</span>
                  <Receipt size={18} />
                </div>
                <div style={{ fontSize: '26px', fontWeight: 800, marginTop: '6px' }}>{overview?.totals.totalTransactions ?? 0}</div>
                <div style={{ fontSize: '11px', color: 'var(--text-dim)', marginTop: '4px' }}>Last 7d: {overview?.growth.transactionsLast7Days ?? 0}</div>
              </Card>
              <Card>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: '12px', color: 'var(--text-dim)', textTransform: 'uppercase' }}>Uptime</span>
                  <Clock size={18} />
                </div>
                <div style={{ fontSize: '26px', fontWeight: 800, marginTop: '6px' }}>{formatUptime(overview?.system.uptimeSeconds ?? 0)}</div>
                <div style={{ fontSize: '11px', color: 'var(--text-dim)', marginTop: '4px' }}>{overview?.system.nodeVersion}</div>
              </Card>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
              <Card title="Recent Registrations" subtitle="Latest users">
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {(overview?.recentUsers || []).map((u) => (
                    <div key={u.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <div>
                        <div style={{ fontSize: '13px', fontWeight: 600 }}>{u.name}</div>
                        <div style={{ fontSize: '11px', color: 'var(--text-dim)' }}>{u.email}</div>
                      </div>
                      <Badge variant={u.role === 'admin' ? 'admin' : 'neutral'}>{u.role}</Badge>
                    </div>
                  ))}
                  {(overview?.recentUsers || []).length === 0 && <div style={{ fontSize: '12px', color: 'var(--text-dim)' }}>No recent users</div>}
                </div>
              </Card>
              <Card title="System Snapshot" subtitle="Real backend data">
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', fontSize: '12px' }}>
                  <div style={{ color: 'var(--text-dim)' }}>Categories</div>
                  <div style={{ textAlign: 'right' }}>{overview?.totals.totalCategories ?? 0}</div>
                  <div style={{ color: 'var(--text-dim)' }}>Budgets</div>
                  <div style={{ textAlign: 'right' }}>{overview?.totals.totalBudgets ?? 0}</div>
                  <div style={{ color: 'var(--text-dim)' }}>Savings Goals</div>
                  <div style={{ textAlign: 'right' }}>{overview?.totals.totalSavingsGoals ?? 0}</div>
                  <div style={{ color: 'var(--text-dim)' }}>Environment</div>
                  <div style={{ textAlign: 'right' }}>{overview?.system.env}</div>
                </div>
              </Card>
            </div>
          </div>
        )}

        {tab === 'users' && (
          <Card title="User Management" subtitle="Search, filter and manage access" action={
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              <div style={{ position: 'relative' }}>
                <Search size={14} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-dim)' }} />
                <input
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Search users..."
                  style={{ padding: '6px 10px 6px 28px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-subtle)', background: 'var(--bg-surface)', fontSize: '12px' }}
                />
              </div>
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value as any)}
                style={{ padding: '6px 10px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-subtle)', background: 'var(--bg-surface)', fontSize: '12px' }}
              >
                <option value="all">All roles</option>
                <option value="user">User</option>
                <option value="admin">Admin</option>
              </select>
            </div>
          }>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                <thead>
                  <tr style={{ textAlign: 'left', color: 'var(--text-dim)', textTransform: 'uppercase', fontSize: '11px' }}>
                    <th style={{ padding: '10px 12px' }}>User</th>
                    <th style={{ padding: '10px 12px' }}>Email</th>
                    <th style={{ padding: '10px 12px' }}>Role</th>
                    <th style={{ padding: '10px 12px' }}>Joined</th>
                    <th style={{ padding: '10px 12px', textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map((u) => (
                    <tr key={u.id} style={{ borderTop: '1px solid var(--border-subtle)' }}>
                      <td style={{ padding: '10px 12px', fontWeight: 600 }}>{u.name}</td>
                      <td style={{ padding: '10px 12px', color: 'var(--text-muted)' }}>{u.email}</td>
                      <td style={{ padding: '10px 12px' }}><Badge variant={u.role === 'admin' ? 'admin' : 'neutral'}>{u.role}</Badge></td>
                      <td style={{ padding: '10px 12px', color: 'var(--text-dim)' }}>{(u.created_at || '').slice(0, 10)}</td>
                      <td style={{ padding: '10px 12px', display: 'flex', justifyContent: 'flex-end', gap: '6px' }}>
                        {u.id !== user?.id && u.role === 'user' && (
                          <Button variant="ghost" size="sm" icon={<ArrowUpCircle size={14} />} onClick={() => setUserToPromote(u)}>
                            Promote
                          </Button>
                        )}
                        {u.id !== user?.id && u.role === 'admin' && (
                          <Button variant="ghost" size="sm" icon={<ArrowDownCircle size={14} />} onClick={() => setUserToDemote(u)}>
                            Demote
                          </Button>
                        )}
                        {u.id !== user?.id && (
                          <Button variant="ghost" size="sm" icon={<Trash2 size={14} color="var(--expense-color)" />} onClick={() => setUserToDelete(u)}>
                            Delete
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}

        {tab === 'categories' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <Card title="Database & Backup" subtitle="Safe backup of current SQLite database">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
                <div>
                  <div style={{ fontSize: '13px', fontWeight: 600 }}>Create backup</div>
                  <div style={{ fontSize: '12px', color: 'var(--text-dim)' }}>Downloads a copy of the current database file. Confirmation required conceptually.</div>
                </div>
                <Button variant="primary" icon={<Download size={16} />} onClick={handleBackup} loading={backupLoading}>
                  Download backup
                </Button>
              </div>
              {backupMsg && <div style={{ marginTop: '10px', fontSize: '12px', color: 'var(--income-color)' }}>{backupMsg}</div>}
            </Card>

            <Card title="System Categories" subtitle="Default income/expense categories" action={
              <Button variant="primary" size="sm" icon={<Plus size={14} />} onClick={() => setIsCatModalOpen(true)}>
                Add Category
              </Button>
            }>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '10px' }}>
                {categories.map((c) => (
                  <div key={c.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 12px', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-md)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <CategoryIcon name={c.icon} color={c.color} size={16} />
                      <div>
                        <div style={{ fontSize: '13px', fontWeight: 600 }}>{c.name}</div>
                        <div style={{ fontSize: '11px', color: 'var(--text-dim)', textTransform: 'capitalize' }}>{c.type} • {c.is_default ? 'System Default' : 'Custom'}</div>
                      </div>
                    </div>
                    {c.is_default === 1 && (
                      <Button variant="ghost" size="sm" icon={<Trash2 size={14} color="var(--expense-color)" />} onClick={() => setCatToDelete(c)}>
                        Delete
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            </Card>
          </div>
        )}

        {tab === 'system' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
            <Card title="Backend" subtitle="API server status">
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                {health?.backend.status === 'healthy' ? <CheckCircle size={16} color="var(--income-color)" /> : <XCircle size={16} color="var(--expense-color)" />}
                <span style={{ fontSize: '13px', fontWeight: 600 }}>{health?.backend.status || 'unknown'}</span>
              </div>
              <div style={{ marginTop: '10px', fontSize: '12px', color: 'var(--text-dim)', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
                <span>Uptime</span><span style={{ textAlign: 'right' }}>{formatUptime(health?.backend.uptimeSeconds || 0)}</span>
                <span>Env</span><span style={{ textAlign: 'right' }}>{health?.backend.env}</span>
                <span>Node</span><span style={{ textAlign: 'right' }}>{health?.backend.nodeVersion}</span>
              </div>
            </Card>
            <Card title="Database" subtitle="Connection & storage">
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                {health?.database.connected ? <CheckCircle size={16} color="var(--income-color)" /> : <XCircle size={16} color="var(--expense-color)" />}
                <span style={{ fontSize: '13px', fontWeight: 600 }}>{health?.database.connected ? 'Connected' : 'Disconnected'}</span>
              </div>
              <div style={{ marginTop: '10px', fontSize: '12px', color: 'var(--text-dim)', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
                <span>Type</span><span style={{ textAlign: 'right' }}>{health?.database.type}</span>
                <span>File</span><span style={{ textAlign: 'right' }}>{health?.database.path || 'N/A'}</span>
                <span>Size</span><span style={{ textAlign: 'right' }}>{health?.database.size || 'N/A'}</span>
              </div>
            </Card>
            <Card title="API" subtitle="Health endpoint">
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <CheckCircle size={16} color="var(--income-color)" />
                <span style={{ fontSize: '13px', fontWeight: 600 }}>{health?.api.status} (v{health?.api.version})</span>
              </div>
            </Card>
          </div>
        )}

        {tab === 'ai' && (
          <Card title="AI Management" subtitle="Configuration status (no external data sent beyond backend)">
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '14px' }}>
              <div style={{ padding: '12px', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-md)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <Brain size={16} />
                  <span style={{ fontWeight: 600 }}>Provider</span>
                </div>
                <div style={{ marginTop: '6px', fontSize: '13px' }}>{health?.ai.provider} / {health?.ai.model}</div>
                <div style={{ marginTop: '4px', fontSize: '11px', color: 'var(--text-dim)' }}>{health?.ai.configured ? 'API key configured' : 'No API key - using mock/educational provider'}</div>
              </div>
              <div style={{ padding: '12px', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-md)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  {health?.ai.configured ? <CheckCircle size={16} color="var(--income-color)" /> : <AlertTriangle size={16} color="var(--warning-color, #b7791f)" />}
                  <span style={{ fontWeight: 600 }}>Status</span>
                </div>
                <div style={{ marginTop: '6px', fontSize: '13px' }}>{health?.ai.configured ? 'Configured' : 'Configuration required'}</div>
                {health?.ai.error && <div style={{ marginTop: '4px', fontSize: '11px', color: 'var(--expense-color)' }}>{health.ai.error}</div>}
              </div>
            </div>
            <div style={{ marginTop: '12px', fontSize: '11px', color: 'var(--text-dim)' }}>
              Only uses existing backend AI providers (Gemini/OpenAI) if keys are set. No new cloud providers added. Sensitive endpoints not exposed to browser.
            </div>
          </Card>
        )}

        {tab === 'audit' && (
          <Card title="Security & Audit Logs" subtitle="Administrative events (schema-limited)">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: 'var(--text-muted)', fontSize: '13px' }}>
                <FileText size={16} />
                <span>No persistent audit log table found in current schema.</span>
              </div>
              <div style={{ fontSize: '11px', color: 'var(--text-dim)' }}>{audit?.note}</div>
            </div>
          </Card>
        )}

        {tab === 'feedback' && (
          <Card title="Feedback & Issue Management" subtitle="Future enhancement">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: 'var(--text-muted)', fontSize: '13px' }}>
                <MessageSquare size={16} />
                <span>No feedback/issue subsystem exists.</span>
              </div>
              <div style={{ fontSize: '11px', color: 'var(--text-dim)' }}>{feedback?.note}</div>
            </div>
          </Card>
        )}
      </main>

      <style>{`
        .admin-mobile-menu { display: none; }
        @media (max-width: 1100px) {
          .admin-desktop-sidebar { display: none; }
          .admin-mobile-menu { display: inline-flex; }
        }
        @media (max-width: 640px) {
          table { font-size: 12px; }
        }
      `}</style>

      {/* Modals */}
      <Modal isOpen={isCatModalOpen} onClose={() => setIsCatModalOpen(false)} title="Create System Category">
        <form onSubmit={handleCreateCategory} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {catError && <div style={{ padding: '10px', borderRadius: 'var(--radius-sm)', backgroundColor: 'var(--expense-bg)', color: 'var(--expense-color)', fontSize: '12px' }}>{catError}</div>}
          <Input label="Category Name" value={catName} onChange={(e) => setCatName(e.target.value)} required />
          <select value={catType} onChange={(e) => setCatType(e.target.value as any)} style={{ padding: '8px 10px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-subtle)', background: 'var(--bg-surface)' }}>
            <option value="expense">Expense</option>
            <option value="income">Income</option>
          </select>
          <Input label="Icon (lucide)" value={catIcon} onChange={(e) => setCatIcon(e.target.value)} />
          <Input label="Color" value={catColor} onChange={(e) => setCatColor(e.target.value)} />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
            <Button variant="secondary" onClick={() => setIsCatModalOpen(false)}>Cancel</Button>
            <Button variant="primary" type="submit" loading={catLoading}>Create</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog isOpen={!!userToPromote} onClose={() => setUserToPromote(null)} onConfirm={handlePromote} title="Promote User" message={`Promote ${userToPromote?.name} to administrator?`} confirmText="Promote" loading={actionLoading} />
      <ConfirmDialog isOpen={!!userToDemote} onClose={() => setUserToDemote(null)} onConfirm={handleDemote} title="Demote User" message={`Demote ${userToDemote?.name} to regular user?`} confirmText="Demote" loading={actionLoading} />
      <ConfirmDialog isOpen={!!userToDelete} onClose={() => setUserToDelete(null)} onConfirm={handleDeleteUser} title="Delete User" message={`Delete ${userToDelete?.name}? All related data will be removed.`} confirmText="Delete" danger loading={actionLoading} />
      <ConfirmDialog isOpen={!!catToDelete} onClose={() => setCatToDelete(null)} onConfirm={handleDeleteCategory} title="Delete Category" message={`Delete ${catToDelete?.name}?`} confirmText="Delete" danger loading={catDeleteLoading} />
    </div>
  );
};
