import { Request, Response } from 'express';
import { categoryRepository } from '../repositories/categoryRepository';
import { sendSuccess, sendError } from '../utils/response';

export const categoryController = {
  list(req: Request, res: Response) {
    if (!req.user) return sendError(res, 'UNAUTHORIZED', 'Authentication required.', 401);

    const type = req.query.type as 'income' | 'expense' | undefined;
    const categories = categoryRepository.findAccessible(req.user.id, type);
    return sendSuccess(res, categories);
  },

  create(req: Request, res: Response) {
    if (!req.user) return sendError(res, 'UNAUTHORIZED', 'Authentication required.', 401);

    const { name, type, icon, color } = req.body;

    if (!name || !type) {
      return sendError(res, 'VALIDATION_ERROR', 'Name and type are required.', 400);
    }
    if (!['income', 'expense'].includes(type)) {
      return sendError(res, 'VALIDATION_ERROR', 'Type must be "income" or "expense".', 400);
    }

    const created = categoryRepository.create({
      name,
      type,
      icon,
      color,
      is_default: 0,
      user_id: req.user.id,
    });

    return sendSuccess(res, created, 201);
  },

  update(req: Request, res: Response) {
    if (!req.user) return sendError(res, 'UNAUTHORIZED', 'Authentication required.', 401);

    const id = parseInt(req.params.id, 10);
    const { name, icon, color } = req.body;
    const isAdmin = req.user.role === 'admin';

    try {
      const updated = categoryRepository.update(id, req.user.id, isAdmin, { name, icon, color });
      if (!updated) {
        return sendError(res, 'NOT_FOUND', 'Category not found.', 404);
      }
      return sendSuccess(res, updated);
    } catch (err: any) {
      return sendError(res, 'FORBIDDEN', err.message, 403);
    }
  },

  delete(req: Request, res: Response) {
    if (!req.user) return sendError(res, 'UNAUTHORIZED', 'Authentication required.', 401);

    const id = parseInt(req.params.id, 10);
    const isAdmin = req.user.role === 'admin';

    try {
      const deleted = categoryRepository.delete(id, req.user.id, isAdmin);
      if (!deleted) {
        return sendError(res, 'NOT_FOUND', 'Category not found or already deleted.', 404);
      }
      return sendSuccess(res, { message: 'Category deleted successfully.' });
    } catch (err: any) {
      return sendError(res, 'BAD_REQUEST', err.message, 400);
    }
  },
};
