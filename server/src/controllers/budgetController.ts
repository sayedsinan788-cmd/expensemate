import { Request, Response } from 'express';
import { budgetRepository } from '../repositories/budgetRepository';
import { categoryRepository } from '../repositories/categoryRepository';
import { sendSuccess, sendError } from '../utils/response';

export const budgetController = {
  list(req: Request, res: Response) {
    if (!req.user) return sendError(res, 'UNAUTHORIZED', 'Authentication required.', 401);

    const budgets = budgetRepository.findByUser(req.user.id);
    return sendSuccess(res, budgets);
  },

  getById(req: Request, res: Response) {
    if (!req.user) return sendError(res, 'UNAUTHORIZED', 'Authentication required.', 401);

    const id = parseInt(req.params.id, 10);
    const budget = budgetRepository.findByIdAndUser(id, req.user.id);
    if (!budget) {
      return sendError(res, 'NOT_FOUND', 'Budget not found.', 404);
    }
    return sendSuccess(res, budget);
  },

  create(req: Request, res: Response) {
    if (!req.user) return sendError(res, 'UNAUTHORIZED', 'Authentication required.', 401);

    const { category_id, amount, period = 'monthly', start_date, end_date } = req.body;

    if (!category_id) {
      return sendError(res, 'VALIDATION_ERROR', 'Category ID is required.', 400);
    }

    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      return sendError(res, 'VALIDATION_ERROR', 'Amount must be a positive number.', 400);
    }

    const category = categoryRepository.findById(parseInt(category_id, 10));
    if (!category) {
      return sendError(res, 'NOT_FOUND', 'Selected category does not exist.', 404);
    }

    // Default dates if omitted: start and end of current month
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const start = start_date || `${year}-${month}-01`;
    const end = end_date || `${year}-${month}-28`;

    const created = budgetRepository.create(req.user.id, {
      category_id: parseInt(category_id, 10),
      amount: numAmount,
      period,
      start_date: start,
      end_date: end,
    });

    return sendSuccess(res, created, 201);
  },

  update(req: Request, res: Response) {
    if (!req.user) return sendError(res, 'UNAUTHORIZED', 'Authentication required.', 401);

    const id = parseInt(req.params.id, 10);
    const existing = budgetRepository.findByIdAndUser(id, req.user.id);
    if (!existing) {
      return sendError(res, 'NOT_FOUND', 'Budget not found or unauthorized.', 404);
    }

    const { category_id, amount, period, start_date, end_date } = req.body;
    const updates: any = {};

    if (category_id !== undefined) {
      const cat = categoryRepository.findById(parseInt(category_id, 10));
      if (!cat) return sendError(res, 'NOT_FOUND', 'Selected category does not exist.', 404);
      updates.category_id = parseInt(category_id, 10);
    }

    if (amount !== undefined) {
      const numAmount = parseFloat(amount);
      if (isNaN(numAmount) || numAmount <= 0) {
        return sendError(res, 'VALIDATION_ERROR', 'Amount must be a positive number.', 400);
      }
      updates.amount = numAmount;
    }

    if (period !== undefined) updates.period = period;
    if (start_date !== undefined) updates.start_date = start_date;
    if (end_date !== undefined) updates.end_date = end_date;

    const updated = budgetRepository.update(id, req.user.id, updates);
    return sendSuccess(res, updated);
  },

  delete(req: Request, res: Response) {
    if (!req.user) return sendError(res, 'UNAUTHORIZED', 'Authentication required.', 401);

    const id = parseInt(req.params.id, 10);
    const deleted = budgetRepository.delete(id, req.user.id);
    if (!deleted) {
      return sendError(res, 'NOT_FOUND', 'Budget not found or already deleted.', 404);
    }
    return sendSuccess(res, { message: 'Budget deleted successfully.' });
  },
};
