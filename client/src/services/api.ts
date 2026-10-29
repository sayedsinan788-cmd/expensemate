import type { DetectionStatus, IngestDetectedExpensePayload } from '../types';
import { apiUrl } from '../config/appConfig';
import { getToken } from './authToken';
import { cacheGet, cacheKey, cacheSet, clearAll } from './responseCache';
import { offlineQueue } from './offlineQueue';
import { ApiError, OfflineError, toApiError } from './apiErrors';

interface QueueMeta {
  op: 'create' | 'update' | 'delete' | 'confirm' | 'dismiss';
  label: string;
  coalesceKey?: string;
  /** Local entity to return immediately when the request is queued offline. */
  optimistic?: () => any;
}

interface RequestMeta {
  /** Cache successful GET responses for offline reads. */
  cache?: boolean;
  /** Clear cached GETs after a successful write. */
  invalidateAll?: boolean;
  /** Queue this write for replay when the network is unavailable. */
  queue?: QueueMeta;
  /** Abort the request after this many milliseconds. */
  timeoutMs?: number;
}

/**
 * Perform an API request.
 *
 * - Reads: on a network failure, fall back to the last cached response.
 * - Writes: on a network failure, enqueue for later sync (optionally returning
 *   an optimistic local object so the UI stays responsive).
 * - The base URL is resolved at call time (see config/appConfig), so a change
 *   to the stored backend URL takes effect without a reload.
 */
async function request<T = any>(
  endpoint: string,
  options: RequestInit = {},
  meta: RequestMeta = {}
): Promise<T> {
  const method = (options.method || 'GET').toUpperCase();
  const token = getToken();

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const key = cacheKey(method, endpoint);
  const controller = meta.timeoutMs && !options.signal ? new AbortController() : null;
  const timeoutId = controller
    ? setTimeout(() => controller.abort(), meta.timeoutMs)
    : undefined;

  try {
    const response = await fetch(apiUrl(endpoint), {
      ...options,
      headers,
      ...(controller ? { signal: controller.signal } : {}),
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw toApiError(response.status, data);
    }

    const result = data?.data;

    if (method === 'GET' && meta.cache) {
      cacheSet(key, result);
    }

    if (method !== 'GET' && meta.invalidateAll) {
      clearAll();
    }

    return result as T;
  } catch (err) {
    if (err instanceof ApiError) throw err;

    const isAbort =
      (typeof DOMException !== 'undefined' &&
        err instanceof DOMException &&
        err.name === 'AbortError') ||
      (typeof err === 'object' && err !== null && (err as any).name === 'AbortError');

    if (isAbort) {
      throw new ApiError('The request timed out. Please try again.', 'REQUEST_TIMEOUT', 0);
    }

    // Anything reaching here is a connectivity failure (fetch rejected).
    if (method === 'GET') {
      if (meta.cache) {
        const cached = cacheGet<T>(key);
        if (cached) return cached.data;
      }
      throw new OfflineError('You are offline and no cached data is available yet.');
    }

    if (meta.queue) {
      const body = options.body ? safeParse(options.body) : undefined;
      offlineQueue.enqueue({
        method: method as any,
        path: endpoint,
        body,
        entity: meta.queue.coalesceKey?.split(':')[0] || 'data',
        label: meta.queue.label,
        coalesceKey: meta.queue.coalesceKey,
      });
      if (meta.queue.optimistic) {
        return meta.queue.optimistic() as T;
      }
      throw new OfflineError('Saved offline — it will sync automatically.');
    }

    throw new OfflineError();
  } finally {
    if (timeoutId !== undefined) clearTimeout(timeoutId);
  }
}

function safeParse(body: BodyInit | null | undefined): Record<string, any> | undefined {
  if (typeof body !== 'string') return undefined;
  try {
    return JSON.parse(body);
  } catch {
    return undefined;
  }
}

function detectionQueue(id: number, op: 'confirm' | 'dismiss' | 'update', label: string, patch: any, optimistic: () => any): RequestMeta {
  return {
    invalidateAll: true,
    queue: { op, label, coalesceKey: `detected-expense:${id}`, optimistic },
  };
}

export const api = {
  auth: {
    login: (credentials: { email: string; password: string; role?: 'user' | 'admin' }) =>
      request('/auth/login', { method: 'POST', body: JSON.stringify(credentials) }),
    register: (userData: { name: string; email: string; password: string; currency?: string }) =>
      request('/auth/register', { method: 'POST', body: JSON.stringify(userData) }),
    me: () => request('/auth/me'),
    updateProfile: (profile: { name?: string; currency?: string }) =>
      request('/auth/profile', { method: 'PATCH', body: JSON.stringify(profile) }),
    updatePassword: (passwords: { currentPassword: string; newPassword: string }) =>
      request('/auth/password', { method: 'PUT', body: JSON.stringify(passwords) }),
    forgotPassword: (email: string) =>
      request<{ message: string; previewUrl?: string; resetToken?: string }>('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
      }),
    verifyResetToken: (token: string) =>
      request<{ valid: boolean; email: string; name: string }>('/auth/verify-reset-token', {
        method: 'POST',
        body: JSON.stringify({ token }),
      }),
    resetPassword: (payload: { token: string; newPassword: string }) =>
      request<{ message: string; email?: string }>('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    logout: () => request('/auth/logout', { method: 'POST' }),
  },

  dashboard: {
    getSummary: () => request('/dashboard/summary', {}, { cache: true }),
  },

  transactions: {
    list: (params: Record<string, any> = {}) => {
      const query = new URLSearchParams();
      Object.entries(params).forEach(([key, val]) => {
        if (val !== undefined && val !== null && val !== '') {
          query.append(key, String(val));
        }
      });
      return request(`/transactions?${query.toString()}`, {}, { cache: true });
    },
    getById: (id: number) => request(`/transactions/${id}`, {}, { cache: true }),
    create: (tx: any) => {
      const tempId = tempIdFor();
      return request(
        '/transactions',
        { method: 'POST', body: JSON.stringify(tx) },
        {
          invalidateAll: true,
          queue: {
            op: 'create',
            label: 'Add transaction',
            coalesceKey: `transaction:${tempId}`,
            optimistic: () => ({ ...tx, id: tempId, version: 1, _pending: true }),
          },
        }
      );
    },
    update: (id: number, tx: any) =>
      request(
        `/transactions/${id}`,
        { method: 'PATCH', body: JSON.stringify(tx) },
        {
          invalidateAll: true,
          queue: {
            op: 'update',
            label: 'Edit transaction',
            coalesceKey: `transaction:${id}`,
            optimistic: () => ({ ...tx, id, version: (tx?.version ?? 1) + 1, _pending: true }),
          },
        }
      ),
    delete: (id: number, version?: number) =>
      request(
        `/transactions/${id}${version !== undefined ? `?version=${version}` : ''}`,
        { method: 'DELETE' },
        {
          invalidateAll: true,
          queue: {
            op: 'delete',
            label: 'Delete transaction',
            coalesceKey: `transaction:${id}`,
            optimistic: () => ({ id, _deleted: true }),
          },
        }
      ),
  },

  categories: {
    list: (type?: 'income' | 'expense') =>
      request(`/categories${type ? `?type=${type}` : ''}`, {}, { cache: true }),
    create: (cat: any) => {
      const tempId = tempIdFor();
      return request(
        '/categories',
        { method: 'POST', body: JSON.stringify(cat) },
        {
          invalidateAll: true,
          queue: {
            op: 'create',
            label: 'Add category',
            coalesceKey: `category:${tempId}`,
            optimistic: () => ({ ...cat, id: tempId, _pending: true }),
          },
        }
      );
    },
    update: (id: number, cat: any) =>
      request(
        `/categories/${id}`,
        { method: 'PATCH', body: JSON.stringify(cat) },
        {
          invalidateAll: true,
          queue: {
            op: 'update',
            label: 'Edit category',
            coalesceKey: `category:${id}`,
            optimistic: () => ({ ...cat, id, _pending: true }),
          },
        }
      ),
    delete: (id: number) =>
      request(
        `/categories/${id}`,
        { method: 'DELETE' },
        {
          invalidateAll: true,
          queue: {
            op: 'delete',
            label: 'Delete category',
            coalesceKey: `category:${id}`,
            optimistic: () => ({ id, _deleted: true }),
          },
        }
      ),
  },

  budgets: {
    list: () => request('/budgets', {}, { cache: true }),
    create: (b: any) => {
      const tempId = tempIdFor();
      return request(
        '/budgets',
        { method: 'POST', body: JSON.stringify(b) },
        {
          invalidateAll: true,
          queue: {
            op: 'create',
            label: 'Add budget',
            coalesceKey: `budget:${tempId}`,
            optimistic: () => ({ ...b, id: tempId, _pending: true }),
          },
        }
      );
    },
    update: (id: number, b: any) =>
      request(
        `/budgets/${id}`,
        { method: 'PATCH', body: JSON.stringify(b) },
        {
          invalidateAll: true,
          queue: {
            op: 'update',
            label: 'Edit budget',
            coalesceKey: `budget:${id}`,
            optimistic: () => ({ ...b, id, _pending: true }),
          },
        }
      ),
    delete: (id: number) =>
      request(
        `/budgets/${id}`,
        { method: 'DELETE' },
        {
          invalidateAll: true,
          queue: {
            op: 'delete',
            label: 'Delete budget',
            coalesceKey: `budget:${id}`,
            optimistic: () => ({ id, _deleted: true }),
          },
        }
      ),
  },

  savingsGoals: {
    list: () => request('/savings-goals', {}, { cache: true }),
    create: (g: any) => {
      const tempId = tempIdFor();
      return request(
        '/savings-goals',
        { method: 'POST', body: JSON.stringify(g) },
        {
          invalidateAll: true,
          queue: {
            op: 'create',
            label: 'Add savings goal',
            coalesceKey: `savings-goal:${tempId}`,
            optimistic: () => ({ ...g, id: tempId, _pending: true }),
          },
        }
      );
    },
    update: (id: number, g: any) =>
      request(
        `/savings-goals/${id}`,
        { method: 'PATCH', body: JSON.stringify(g) },
        {
          invalidateAll: true,
          queue: {
            op: 'update',
            label: 'Edit savings goal',
            coalesceKey: `savings-goal:${id}`,
            optimistic: () => ({ ...g, id, _pending: true }),
          },
        }
      ),
    delete: (id: number) =>
      request(
        `/savings-goals/${id}`,
        { method: 'DELETE' },
        {
          invalidateAll: true,
          queue: {
            op: 'delete',
            label: 'Delete savings goal',
            coalesceKey: `savings-goal:${id}`,
            optimistic: () => ({ id, _deleted: true }),
          },
        }
      ),
  },

  analytics: {
    getSummary: (startDate?: string, endDate?: string) => {
      const q = new URLSearchParams();
      if (startDate) q.append('startDate', startDate);
      if (endDate) q.append('endDate', endDate);
      return request(`/analytics/summary?${q.toString()}`, {}, { cache: true });
    },
    getCategoryBreakdown: (type = 'expense', startDate?: string, endDate?: string) => {
      const q = new URLSearchParams({ type });
      if (startDate) q.append('startDate', startDate);
      if (endDate) q.append('endDate', endDate);
      return request(`/analytics/category-breakdown?${q.toString()}`, {}, { cache: true });
    },
    getTrends: () => request('/analytics/trends', {}, { cache: true }),
  },

  ai: {
    chat: (payload: { message: string; sessionId?: number }) =>
      request(
        '/ai/chat',
        { method: 'POST', body: JSON.stringify(payload) },
        { timeoutMs: 45_000 }
      ),
    getContext: () => request('/ai/context', {}, { cache: false }),
    listSessions: () => request('/ai/sessions', {}, { cache: true }),
    getSessionMessages: (sessionId: number) => request(`/ai/sessions/${sessionId}/messages`, {}, { cache: true }),
    deleteSession: (sessionId: number) => request(`/ai/sessions/${sessionId}`, { method: 'DELETE' }),
  },

  detectedExpenses: {
    list: (status?: DetectionStatus) =>
      request(`/detected-expenses${status ? `?status=${status}` : ''}`, {}, { cache: true }),
    getById: (id: number) => request(`/detected-expenses/${id}`, {}, { cache: true }),
    /** Submit a sanitized detection from the device. Never sends raw text. */
    ingest: (payload: IngestDetectedExpensePayload) =>
      request('/detected-expenses', { method: 'POST', body: JSON.stringify(payload) }),
    update: (id: number, patch: Record<string, any>) =>
      request(
        `/detected-expenses/${id}`,
        { method: 'PATCH', body: JSON.stringify(patch) },
        detectionQueue(id, 'update', 'Edit detected expense', patch, () => ({ id, ...patch, _pending: true }))
      ),
    confirm: (id: number, overrides: Record<string, any> = {}) =>
      request(
        `/detected-expenses/${id}/confirm`,
        { method: 'POST', body: JSON.stringify(overrides) },
        detectionQueue(id, 'confirm', 'Confirm detected expense', overrides, () => ({
          id,
          status: 'confirmed',
          ...overrides,
          _pending: true,
        }))
      ),
    dismiss: (id: number) =>
      request(
        `/detected-expenses/${id}/dismiss`,
        { method: 'POST' },
        detectionQueue(id, 'dismiss', 'Dismiss detected expense', {}, () => ({
          id,
          status: 'dismissed',
          _pending: true,
        }))
      ),
    remove: (id: number) =>
      request(
        `/detected-expenses/${id}`,
        { method: 'DELETE' },
        {
          invalidateAll: true,
          queue: {
            op: 'delete',
            label: 'Delete detected expense',
            coalesceKey: `detected-expense:${id}`,
            optimistic: () => ({ id, _deleted: true }),
          },
        }
      ),
    clearReviewed: () => request('/detected-expenses/clear', { method: 'DELETE' }, { invalidateAll: true }),
  },

  admin: {
    getOverview: () => request('/admin/overview', {}, { cache: true }),
    getUsers: () => request('/admin/users', {}, { cache: true }),
    updateUserStatus: (id: number, payload: { action?: 'promote' | 'demote'; role?: 'user' | 'admin' }) =>
      request('/admin/users/' + id + '/status', { method: 'PATCH', body: JSON.stringify(payload) }, { invalidateAll: true }),
    deleteUser: (id: number) => request('/admin/users/' + id, { method: 'DELETE' }, { invalidateAll: true }),
    getCategories: () => request('/admin/categories', {}, { cache: true }),
    createCategory: (cat: any) =>
      request('/admin/categories', { method: 'POST', body: JSON.stringify(cat) }, { invalidateAll: true }),
    updateCategory: (id: number, cat: any) =>
      request('/admin/categories/' + id, { method: 'PATCH', body: JSON.stringify(cat) }, { invalidateAll: true }),
    deleteCategory: (id: number) => request('/admin/categories/' + id, { method: 'DELETE' }, { invalidateAll: true }),
    getStats: () => request('/admin/stats', {}, { cache: true }),
    getSystemHealth: () => request('/admin/system/health', {}, { cache: false }),
    testAIConnection: () => request('/admin/ai/test', { method: 'POST' }, { cache: false }),
    createBackup: async () => {
      const token = getToken();
      const headers: Record<string, string> = {};
      if (token) headers['Authorization'] = 'Bearer ' + token;
      const res = await fetch(apiUrl('/admin/backup/create'), { method: 'POST', headers });
      if (!res.ok) {
        let data: any = {};
        try {
          data = await res.json();
        } catch (e) {
          // ignore
        }
        throw toApiError(res.status, data);
      }
      const blob = await res.blob();
      const cd = res.headers.get('content-disposition') || '';
      const m = cd.match(/filename="([^"]+)"/);
      const filename = m ? m[1] : 'expensemate-backup-' + Date.now() + '.db';
      return { blob, filename };
    },
    getAuditLogs: () => request('/admin/audit-logs', {}, { cache: false }),
    getFeedback: (params?: { status?: string; type?: string; search?: string }) => {
      const q = new URLSearchParams();
      if (params?.status) q.append('status', params.status);
      if (params?.type) q.append('type', params.type);
      if (params?.search) q.append('search', params.search);
      const qs = q.toString() ? `?${q.toString()}` : '';
      return request(`/admin/feedback${qs}`, {}, { cache: false });
    },
    updateFeedbackStatus: (id: number, payload: { status: string; admin_notes?: string }) =>
      request(`/admin/feedback/${id}/status`, { method: 'PATCH', body: JSON.stringify(payload) }),
    deleteFeedback: (id: number) =>
      request(`/admin/feedback/${id}`, { method: 'DELETE' }),
  },
  feedback: {
    submit: (payload: { type: string; rating?: number | null; message: string }) =>
      request('/feedback', { method: 'POST', body: JSON.stringify(payload) }, { invalidateAll: true }),
    getMyFeedback: () => request('/feedback/my', {}, { cache: false }),
  },
};

function tempIdFor(){ return -((Date.now() % 1000000000) + Math.floor(Math.random() * 1000)); }
