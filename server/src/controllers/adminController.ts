import { Request, Response } from 'express';
import { userRepository } from '../repositories/userRepository';
import { categoryRepository } from '../repositories/categoryRepository';
import { queryOne } from '../config/database';
import { sendSuccess, sendError } from '../utils/response';

export const adminController = {
  getUsers(req: Request, res: Response) {
    const users = userRepository.findAll();
    return sendSuccess(res, users);
  },

  deleteUser(req: Request, res: Response) {
    const targetUserId = parseInt(req.params.id, 10);
    if (req.user && req.user.id === targetUserId) {
      return sendError(res, 'BAD_REQUEST', 'Administrators cannot delete their own active account.', 400);
    }

    const deleted = userRepository.delete(targetUserId);
    if (!deleted) {
      return sendError(res, 'NOT_FOUND', 'User not found.', 404);
    }
    return sendSuccess(res, { message: 'User account and associated data removed successfully.' });
  },

  getCategories(req: Request, res: Response) {
    const categories = categoryRepository.findAllAdmin();
    return sendSuccess(res, categories);
  },

  createCategory(req: Request, res: Response) {
    const { name, type, icon, color, is_default = 1 } = req.body;

    if (!name || !type) {
      return sendError(res, 'VALIDATION_ERROR', 'Name and type are required.', 400);
    }

    const created = categoryRepository.create({
      name,
      type,
      icon: icon || 'Tag',
      color: color || '#64748b',
      is_default: is_default ? 1 : 0,
      user_id: null,
    });

    return sendSuccess(res, created, 201);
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
  },
};
