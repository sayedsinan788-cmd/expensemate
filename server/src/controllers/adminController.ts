import { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { userRepository } from '../repositories/userRepository';
import { categoryRepository } from '../repositories/categoryRepository';
import { feedbackRepository, FeedbackStatus } from '../repositories/feedbackRepository';
import { getActiveDbPath, getDatabase, persistDatabase, queryOne } from '../config/database';
import { config } from '../config';
import { getAIProvider } from '../ai/providers';
import { AIProviderError } from '../ai/providers/aiProvider';
import { sendSuccess, sendError } from '../utils/response';
import { logger } from '../utils/logger';

function isPrivateNetworkHost(hostname: string): boolean {
  const h = hostname.toLowerCase();
  if (h === 'localhost' || h === '127.0.0.1' || h === '::1' || h === '[::1]') return true;
  if (h.endsWith('.local') || h.endsWith('.localhost')) return true;
  const ipv4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(h);
  if (!ipv4) return false;
  const [a, b] = [Number(ipv4[1]), Number(ipv4[2])];
  if (a === 10) return true;
  if (a === 192 && b === 168) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 169 && b === 254) return true;
  return false;
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
}

export const adminController = {
  getOverview(req: Request, res: Response) {
    try {
      const userCount = queryOne<{ count: number }>('SELECT COUNT(*) as count FROM users');
      const activeUsers = queryOne<{ count: number }>(
        "SELECT COUNT(*) as count FROM users WHERE role IN ('user','admin')"
      ); // All users are considered active in current schema
      const adminCount = queryOne<{ count: number }>("SELECT COUNT(*) as count FROM users WHERE role='admin'");
      const categoryCount = queryOne<{ count: number }>('SELECT COUNT(*) as count FROM categories');
      const transactionCount = queryOne<{ count: number }>('SELECT COUNT(*) as count FROM transactions');
      const budgetsCount = queryOne<{ count: number }>('SELECT COUNT(*) as count FROM budgets');
      const goalsCount = queryOne<{ count: number }>('SELECT COUNT(*) as count FROM savings_goals');

      // New registrations in last 7 and 30 days
      const new7 = queryOne<{ count: number }>(
        "SELECT COUNT(*) as count FROM users WHERE datetime(created_at) >= datetime('now','-7 days')"
      );
      const new30 = queryOne<{ count: number }>(
        "SELECT COUNT(*) as count FROM users WHERE datetime(created_at) >= datetime('now','-30 days')"
      );

      // Transactions trend (last 7 days)
      const tx7 = queryOne<{ count: number }>(
        "SELECT COUNT(*) as count FROM transactions WHERE datetime(transaction_date) >= datetime('now','-7 days')"
      );

      // Recent users
      const recentUsers = (function () {
        try {
          const db = getDatabase();
          const stmt = db.prepare(
            'SELECT id, name, email, role, created_at FROM users ORDER BY datetime(created_at) DESC, id DESC LIMIT 5'
          );
          const rows: any[] = [];
          while (stmt.step()) rows.push(stmt.getAsObject());
          stmt.free();
          return rows;
        } catch {
          return [];
        }
      })();

      return sendSuccess(res, {
        totals: {
          totalUsers: userCount ? userCount.count : 0,
          activeUsers: activeUsers ? activeUsers.count : 0,
          suspendedUsers: 0,
          admins: adminCount ? adminCount.count : 0,
          totalCategories: categoryCount ? categoryCount.count : 0,
          totalTransactions: transactionCount ? transactionCount.count : 0,
          totalBudgets: budgetsCount ? budgetsCount.count : 0,
          totalSavingsGoals: goalsCount ? goalsCount.count : 0,
        },
        growth: {
          newLast7Days: new7 ? new7.count : 0,
          newLast30Days: new30 ? new30.count : 0,
          transactionsLast7Days: tx7 ? tx7.count : 0,
        },
        recentUsers,
        system: {
          nodeVersion: process.version,
          uptimeSeconds: Math.floor(process.uptime()),
          env: config.env,
        },
      });
    } catch (err: any) {
      logger.error('Admin getOverview failed:', err);
      return sendError(res, 'INTERNAL_ERROR', 'Failed to load overview', 500);
    }
  },

  getUsers(req: Request, res: Response) {
    try {
      const users = userRepository.findAll();
      return sendSuccess(res, users);
    } catch (err: any) {
      return sendError(res, 'INTERNAL_ERROR', 'Failed to load users', 500);
    }
  },

  updateUserStatus(req: Request, res: Response) {
    try {
      const targetUserId = parseInt(req.params.id, 10);
      if (isNaN(targetUserId)) {
        return sendError(res, 'VALIDATION_ERROR', 'Invalid user id', 400);
      }
      if (req.user && req.user.id === targetUserId) {
        return sendError(res, 'BAD_REQUEST', 'You cannot modify your own account.', 400);
      }

      const { role, action } = req.body as { role?: 'user' | 'admin'; action?: 'promote' | 'demote' };

      const target = userRepository.findById(targetUserId);
      if (!target) {
        return sendError(res, 'NOT_FOUND', 'User not found.', 404);
      }

      // Prevent removing last admin
      if (action === 'demote' || role === 'user') {
        if (target.role === 'admin') {
          const adminCount = queryOne<{ count: number }>("SELECT COUNT(*) as count FROM users WHERE role='admin'");
          if (adminCount && adminCount.count <= 1) {
            return sendError(res, 'BAD_REQUEST', 'Cannot demote the last administrator.', 400);
          }
        }
      }

      if (action === 'promote' || role === 'admin') {
        const updated = userRepository.update(targetUserId, { name: target.name, currency: target.currency } as any);
        // userRepository.update doesn't handle role; do direct update
        try {
          const db = getDatabase();
          db.run('UPDATE users SET role = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', ['admin', targetUserId]);
          persistDatabase();
        } catch (e: any) {
          return sendError(res, 'INTERNAL_ERROR', e.message || 'Failed to update role', 500);
        }
        const refreshed = userRepository.findById(targetUserId);
        return sendSuccess(res, refreshed ? { ...refreshed, password_hash: undefined } : refreshed);
      }

      if (action === 'demote' || role === 'user') {
        try {
          const db = getDatabase();
          db.run('UPDATE users SET role = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', ['user', targetUserId]);
          persistDatabase();
        } catch (e: any) {
          return sendError(res, 'INTERNAL_ERROR', e.message || 'Failed to update role', 500);
        }
        const refreshed = userRepository.findById(targetUserId);
        return sendSuccess(res, refreshed ? { ...refreshed, password_hash: undefined } : refreshed);
      }

      return sendError(res, 'VALIDATION_ERROR', 'No valid action provided', 400);
    } catch (err: any) {
      return sendError(res, 'INTERNAL_ERROR', 'Failed to update user status', 500);
    }
  },

  deleteUser(req: Request, res: Response) {
    try {
      const targetUserId = parseInt(req.params.id, 10);
      if (req.user && req.user.id === targetUserId) {
        return sendError(res, 'BAD_REQUEST', 'Administrators cannot delete their own active account.', 400);
      }

      const target = userRepository.findById(targetUserId);
      if (!target) {
        return sendError(res, 'NOT_FOUND', 'User not found.', 404);
      }
      if (target.role === 'admin') {
        const adminCount = queryOne<{ count: number }>("SELECT COUNT(*) as count FROM users WHERE role='admin'");
        if (adminCount && adminCount.count <= 1) {
          return sendError(res, 'BAD_REQUEST', 'Cannot delete the last administrator.', 400);
        }
      }

      const deleted = userRepository.delete(targetUserId);
      if (!deleted) {
        return sendError(res, 'NOT_FOUND', 'User not found.', 404);
      }
      return sendSuccess(res, { message: 'User account and associated data removed successfully.' });
    } catch (err: any) {
      return sendError(res, 'INTERNAL_ERROR', err.message || 'Failed to delete user', 500);
    }
  },

  getCategories(req: Request, res: Response) {
    try {
      const categories = categoryRepository.findAllAdmin();
      return sendSuccess(res, categories);
    } catch (err: any) {
      return sendError(res, 'INTERNAL_ERROR', 'Failed to load categories', 500);
    }
  },

  createCategory(req: Request, res: Response) {
    const { name, type, icon, color, is_default = 1 } = req.body;

    if (!name || !type) {
      return sendError(res, 'VALIDATION_ERROR', 'Name and type are required.', 400);
    }

    try {
      const created = categoryRepository.create({
        name,
        type,
        icon: icon || 'Tag',
        color: color || '#64748b',
        is_default: is_default ? 1 : 0,
        user_id: null,
      });

      return sendSuccess(res, created, 201);
    } catch (err: any) {
      return sendError(res, 'INTERNAL_ERROR', err.message || 'Failed to create category', 500);
    }
  },

  updateCategory(req: Request, res: Response) {
    const id = parseInt(req.params.id, 10);
    const { name, icon, color } = req.body;

    try {
      const updated = categoryRepository.update(id, req.user!.id, true, { name, icon, color });
      if (!updated) {
        return sendError(res, 'NOT_FOUND', 'Category not found.', 404);
      }
      return sendSuccess(res, updated);
    } catch (err: any) {
      return sendError(res, 'BAD_REQUEST', err.message, 400);
    }
  },

  deleteCategory(req: Request, res: Response) {
    const id = parseInt(req.params.id, 10);

    try {
      const deleted = categoryRepository.delete(id, req.user!.id, true);
      if (!deleted) {
        return sendError(res, 'NOT_FOUND', 'Category not found or already deleted.', 404);
      }
      return sendSuccess(res, { message: 'Category removed successfully.' });
    } catch (err: any) {
      return sendError(res, 'BAD_REQUEST', err.message, 400);
    }
  },

  getStats(req: Request, res: Response) {
    try {
      const userCount = queryOne<{ count: number }>('SELECT COUNT(*) as count FROM users');
      const categoryCount = queryOne<{ count: number }>('SELECT COUNT(*) as count FROM categories');
      const transactionCount = queryOne<{ count: number }>('SELECT COUNT(*) as count FROM transactions');

      return sendSuccess(res, {
        totalUsers: userCount ? userCount.count : 0,
        totalCategories: categoryCount ? categoryCount.count : 0,
        totalTransactionsRecorded: transactionCount ? transactionCount.count : 0,
        systemUptimeSeconds: Math.floor(process.uptime()),
        nodeVersion: process.version,
      });
    } catch (err: any) {
      return sendError(res, 'INTERNAL_ERROR', 'Failed to load stats', 500);
    }
  },

  getSystemHealth(req: Request, res: Response) {
    try {
      const dbPath = getActiveDbPath();
      let dbOk = false;
      try {
        getDatabase();
        queryOne('SELECT 1 as ok');
        dbOk = true;
      } catch {
        dbOk = false;
      }

      let dbSize: string | undefined;
      try {
        if (dbPath && fs.existsSync(dbPath)) {
          const stat = fs.statSync(dbPath);
          dbSize = formatBytes(stat.size);
        }
      } catch {
        /* ignore */
      }

      const aiKey = config.aiProvider === 'openai' ? config.aiApiKey : config.geminiApiKey;
      const hasKey = Boolean(aiKey && aiKey.trim());
      let aiStatus: any = {
        configured: config.aiProvider === 'mock' || hasKey,
        provider: config.aiProvider,
        model: config.aiModel,
        hasKey,
      };
      try {
        getAIProvider();
      } catch (e: any) {
        aiStatus = {
          configured: false,
          provider: config.aiProvider,
          model: config.aiModel,
          hasKey,
          error:
            e instanceof AIProviderError
              ? e.message
              : 'The AI provider is not available with the current server configuration.',
        };
      }

      return sendSuccess(res, {
        backend: { status: 'healthy', uptimeSeconds: Math.floor(process.uptime()), env: config.env, nodeVersion: process.version },
        database: { connected: dbOk, type: 'sqlite(sql.js)', path: dbPath ? path.basename(dbPath) : undefined, size: dbSize },
        api: { status: 'healthy', version: '1.0.0' },
        ai: aiStatus,
        sync: { note: 'Client-side offline queue with server sync available' },
        timestamp: new Date().toISOString(),
      });
    } catch (err: any) {
      logger.error('Admin getSystemHealth failed:', err);
      return sendError(res, 'INTERNAL_ERROR', 'Failed to load system health', 500);
    }
  },

  async testAIConnection(req: Request, res: Response) {
    const startedAt = Date.now();
    try {
      const provider = getAIProvider();
      await provider.generateReply('Reply with the single word OK.');
      return sendSuccess(res, {
        connected: true,
        provider: provider.name,
        model: config.aiModel,
        latencyMs: Date.now() - startedAt,
      });
    } catch (err: any) {
      if (err instanceof AIProviderError) {
        return sendSuccess(res, {
          connected: false,
          provider: config.aiProvider,
          model: config.aiModel,
          code: err.code,
          message: err.message,
          latencyMs: Date.now() - startedAt,
        });
      }
      logger.error('Admin testAIConnection failed:', err);
      return sendSuccess(res, {
        connected: false,
        provider: config.aiProvider,
        model: config.aiModel,
        code: 'AI_UNAVAILABLE',
        message: 'The AI service could not be reached. Check the server configuration.',
        latencyMs: Date.now() - startedAt,
      });
    }
  },

  createBackup(req: Request, res: Response) {
    try {
      const dbPath = getActiveDbPath();
      if (!dbPath) {
        return sendError(res, 'INTERNAL_ERROR', 'Database path not available', 500);
      }
      // Persist current in-memory state
      try {
        persistDatabase();
      } catch {
        /* best effort */
      }
      if (!fs.existsSync(dbPath)) {
        return sendError(res, 'INTERNAL_ERROR', 'Database file not found', 500);
      }
      const data = fs.readFileSync(dbPath);
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const backupName = `expensemate-backup-${timestamp}.db`;
      const backupDir = path.resolve(process.cwd(), 'backups');
      try {
        if (!fs.existsSync(backupDir)) fs.mkdirSync(backupDir, { recursive: true });
        fs.writeFileSync(path.join(backupDir, backupName), data);
      } catch (e: any) {
        logger.warn('Failed to write backup to backups dir:', e.message);
      }
      res.setHeader('Content-Type', 'application/octet-stream');
      res.setHeader('Content-Disposition', `attachment; filename="${backupName}"`);
      res.setHeader('Content-Length', data.length);
      return res.send(data);
    } catch (err: any) {
      logger.error('Admin createBackup failed:', err);
      return sendError(res, 'INTERNAL_ERROR', 'Failed to create backup', 500);
    }
  },

  getAuditLogs(req: Request, res: Response) {
    // No dedicated audit log table in current schema; return structured empty state
    return sendSuccess(res, {
      logs: [],
      note: 'No audit log storage is configured in the current schema. Critical actions are enforced server-side.',
    });
  },

  getFeedback(req: Request, res: Response) {
    try {
      const { status, type, search } = (req.query || {}) as { status?: string; type?: string; search?: string };
      const items = feedbackRepository.findAll({ status, type, search });
      return sendSuccess(res, { items, feedback: items });
    } catch (err: any) {
      logger.error('Failed to get admin feedback:', err);
      return sendError(res, 'INTERNAL_ERROR', 'Failed to retrieve feedback.', 500);
    }
  },

  updateFeedbackStatus(req: Request, res: Response) {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id) || id <= 0) {
      return sendError(res, 'VALIDATION_ERROR', 'Invalid feedback id.', 400);
    }

    const { status, admin_notes } = req.body || {};
    const validStatuses: FeedbackStatus[] = ['pending', 'reviewed', 'resolved'];
    if (!status || !validStatuses.includes(status as FeedbackStatus)) {
      return sendError(
        res,
        'VALIDATION_ERROR',
        `Status must be one of: ${validStatuses.join(', ')}.`,
        400
      );
    }

    try {
      const updated = feedbackRepository.updateStatus(
        id,
        status as FeedbackStatus,
        typeof admin_notes === 'string' ? admin_notes.trim() : undefined
      );

      if (!updated) {
        return sendError(res, 'NOT_FOUND', 'Feedback not found.', 404);
      }

      logger.info('Feedback status updated by admin', { feedbackId: id, status });
      return sendSuccess(res, updated);
    } catch (err: any) {
      logger.error('Failed to update feedback status:', err);
      return sendError(res, 'INTERNAL_ERROR', 'Failed to update feedback.', 500);
    }
  },

  deleteFeedback(req: Request, res: Response) {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id) || id <= 0) {
      return sendError(res, 'VALIDATION_ERROR', 'Invalid feedback id.', 400);
    }

    try {
      const deleted = feedbackRepository.delete(id);
      if (!deleted) {
        return sendError(res, 'NOT_FOUND', 'Feedback not found or already deleted.', 404);
      }

      logger.info('Feedback deleted by admin', { feedbackId: id });
      return sendSuccess(res, { message: 'Feedback deleted successfully.' });
    } catch (err: any) {
      logger.error('Failed to delete feedback:', err);
      return sendError(res, 'INTERNAL_ERROR', 'Failed to delete feedback.', 500);
    }
  },
};

