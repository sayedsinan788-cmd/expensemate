import { Request, Response } from 'express';
import { savingsGoalRepository } from '../repositories/savingsGoalRepository';
import { sendSuccess, sendError } from '../utils/response';

export const savingsGoalController = {
  list(req: Request, res: Response) {
    if (!req.user) return sendError(res, 'UNAUTHORIZED', 'Authentication required.', 401);

    const goals = savingsGoalRepository.findByUser(req.user.id);
    return sendSuccess(res, goals);
  },

  getById(req: Request, res: Response) {
    if (!req.user) return sendError(res, 'UNAUTHORIZED', 'Authentication required.', 401);

    const id = parseInt(req.params.id, 10);
    const goal = savingsGoalRepository.findByIdAndUser(id, req.user.id);
    if (!goal) {
      return sendError(res, 'NOT_FOUND', 'Savings goal not found.', 404);
    }
    return sendSuccess(res, goal);
  },

  create(req: Request, res: Response) {
    if (!req.user) return sendError(res, 'UNAUTHORIZED', 'Authentication required.', 401);

    const { name, target_amount, current_amount, target_date, color } = req.body;

    if (!name || !name.trim()) {
      return sendError(res, 'VALIDATION_ERROR', 'Goal name is required.', 400);
    }

    const numTarget = parseFloat(target_amount);
    if (isNaN(numTarget) || numTarget <= 0) {
      return sendError(res, 'VALIDATION_ERROR', 'Target amount must be a positive number.', 400);
    }

    const numCurrent = current_amount !== undefined ? parseFloat(current_amount) : 0;
    if (isNaN(numCurrent) || numCurrent < 0) {
      return sendError(res, 'VALIDATION_ERROR', 'Current amount cannot be negative.', 400);
    }

    const created = savingsGoalRepository.create(req.user.id, {
      name,
      target_amount: numTarget,
      current_amount: numCurrent,
      target_date,
      color,
    });

    return sendSuccess(res, created, 201);
  },

  update(req: Request, res: Response) {
    if (!req.user) return sendError(res, 'UNAUTHORIZED', 'Authentication required.', 401);

    const id = parseInt(req.params.id, 10);
    const existing = savingsGoalRepository.findByIdAndUser(id, req.user.id);
    if (!existing) {
      return sendError(res, 'NOT_FOUND', 'Savings goal not found or unauthorized.', 404);
    }

    const { name, target_amount, current_amount, target_date, color } = req.body;
    const updates: any = {};

    if (name !== undefined) updates.name = name;

    if (target_amount !== undefined) {
      const numTarget = parseFloat(target_amount);
      if (isNaN(numTarget) || numTarget <= 0) {
        return sendError(res, 'VALIDATION_ERROR', 'Target amount must be a positive number.', 400);
      }
      updates.target_amount = numTarget;
    }

    if (current_amount !== undefined) {
      const numCurrent = parseFloat(current_amount);
      if (isNaN(numCurrent) || numCurrent < 0) {
        return sendError(res, 'VALIDATION_ERROR', 'Current amount cannot be negative.', 400);
      }
      updates.current_amount = numCurrent;
    }

    if (target_date !== undefined) updates.target_date = target_date;
    if (color !== undefined) updates.color = color;

    const updated = savingsGoalRepository.update(id, req.user.id, updates);
    return sendSuccess(res, updated);
  },

  delete(req: Request, res: Response) {
    if (!req.user) return sendError(res, 'UNAUTHORIZED', 'Authentication required.', 401);

    const id = parseInt(req.params.id, 10);
    const deleted = savingsGoalRepository.delete(id, req.user.id);
    if (!deleted) {
      return sendError(res, 'NOT_FOUND', 'Savings goal not found or already deleted.', 404);
    }
    return sendSuccess(res, { message: 'Savings goal deleted successfully.' });
  },
};
