import { Request, Response } from 'express';
import { transactionRepository } from '../repositories/transactionRepository';
import { categoryRepository } from '../repositories/categoryRepository';
import { sendSuccess, sendError } from '../utils/response';

export const transactionController = {
  list(req: Request, res: Response) {
    if (!req.user) return sendError(res, 'UNAUTHORIZED', 'Authentication required.', 401);

    const {
      startDate,
      endDate,
      type,
      categoryId,
      paymentMethod,
      source,
      search,
      sortBy,
      sortOrder,
      page = '1',
      limit = '20',
    } = req.query;

    const pageNum = Math.max(1, parseInt(page as string, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit as string, 10) || 20));
    const offset = (pageNum - 1) * limitNum;

    const filters = {
      startDate: startDate as string | undefined,
      endDate: endDate as string | undefined,
      type: type as 'income' | 'expense' | undefined,
      categoryId: categoryId ? parseInt(categoryId as string, 10) : undefined,
      paymentMethod: paymentMethod as string | undefined,
      source: source as 'manual' | 'auto_detected' | undefined,
      search: search as string | undefined,
      sortBy: sortBy as 'transaction_date' | 'amount' | 'created_at' | undefined,
      sortOrder: sortOrder as 'ASC' | 'DESC' | undefined,
      limit: limitNum,
      offset,
    };

    const { transactions, total } = transactionRepository.find(req.user.id, filters);

    return sendSuccess(res, {
      transactions,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum),
      },
    });
  },

  getById(req: Request, res: Response) {
    if (!req.user) return sendError(res, 'UNAUTHORIZED', 'Authentication required.', 401);

    const id = parseInt(req.params.id, 10);
    const tx = transactionRepository.findByIdAndUser(id, req.user.id);
    if (!tx) {
      return sendError(res, 'NOT_FOUND', 'Transaction not found.', 404);
    }
    return sendSuccess(res, tx);
  },

  create(req: Request, res: Response) {
    if (!req.user) return sendError(res, 'UNAUTHORIZED', 'Authentication required.', 401);

    const { type, amount, category_id, description, transaction_date, payment_method } = req.body;

    if (!type || !['income', 'expense'].includes(type)) {
      return sendError(res, 'VALIDATION_ERROR', 'Type must be "income" or "expense".', 400);
    }

    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      return sendError(res, 'VALIDATION_ERROR', 'Amount must be a positive number.', 400);
    }

    if (!category_id) {
      return sendError(res, 'VALIDATION_ERROR', 'Category ID is required.', 400);
    }

    const category = categoryRepository.findById(parseInt(category_id, 10));
    if (!category) {
      return sendError(res, 'NOT_FOUND', 'Selected category does not exist.', 404);
    }

    const date = transaction_date ? transaction_date : new Date().toISOString().split('T')[0];

    const created = transactionRepository.create(req.user.id, {
      type,
      amount: numAmount,
      category_id: parseInt(category_id, 10),
      description: description || '',
      transaction_date: date,
      // Source is always server-controlled for manual entry; clients cannot
      // forge 'auto_detected'.
      source: 'manual',
      payment_method: typeof payment_method === 'string' ? payment_method.slice(0, 40) : null,
    });

    return sendSuccess(res, created, 201);
  },

  update(req: Request, res: Response) {
    if (!req.user) return sendError(res, 'UNAUTHORIZED', 'Authentication required.', 401);

    const id = parseInt(req.params.id, 10);
    const existing = transactionRepository.findByIdAndUser(id, req.user.id);
    if (!existing) {
      return sendError(res, 'NOT_FOUND', 'Transaction not found or unauthorized.', 404);
    }

    // Optimistic concurrency: if the client tells us which version it edited,
    // reject a stale write so two devices can't silently overwrite each other.
    const expectedVersionRaw = (req.body as any).version ?? (req.body as any).expected_version;
    if (expectedVersionRaw !== undefined && expectedVersionRaw !== null) {
      const expectedVersion = parseInt(String(expectedVersionRaw), 10);
      if (!isNaN(expectedVersion) && expectedVersion !== existing.version) {
        return sendError(
          res,
          'CONFLICT',
          'This transaction was changed on another device. Refresh and try again.',
          409,
          { current: existing }
        );
      }
    }

    const { type, amount, category_id, description, transaction_date, payment_method } = req.body;
    const updates: any = {};

    if (type !== undefined) {
      if (!['income', 'expense'].includes(type)) {
        return sendError(res, 'VALIDATION_ERROR', 'Type must be "income" or "expense".', 400);
      }
      updates.type = type;
    }

    if (amount !== undefined) {
      const numAmount = parseFloat(amount);
      if (isNaN(numAmount) || numAmount <= 0) {
        return sendError(res, 'VALIDATION_ERROR', 'Amount must be a positive number.', 400);
      }
      updates.amount = numAmount;
    }

    if (category_id !== undefined) {
      const cat = categoryRepository.findById(parseInt(category_id, 10));
      if (!cat) {
        return sendError(res, 'NOT_FOUND', 'Selected category does not exist.', 404);
      }
      updates.category_id = parseInt(category_id, 10);
    }

    if (description !== undefined) {
      updates.description = description;
    }

    if (transaction_date !== undefined) {
      updates.transaction_date = transaction_date;
    }

    if (payment_method !== undefined) {
      updates.payment_method = typeof payment_method === 'string' ? payment_method.slice(0, 40) : null;
    }

    const updated = transactionRepository.update(id, req.user.id, updates);
    return sendSuccess(res, updated);
  },

  delete(req: Request, res: Response) {
    if (!req.user) return sendError(res, 'UNAUTHORIZED', 'Authentication required.', 401);

    const id = parseInt(req.params.id, 10);
    const existing = transactionRepository.findByIdAndUser(id, req.user.id);
    if (!existing) {
      return sendError(res, 'NOT_FOUND', 'Transaction not found or already deleted.', 404);
    }

    // Optional optimistic concurrency for deletes (version passed as a query
    // parameter, since DELETE bodies are not reliably forwarded).
    const expectedVersionRaw = (req.query.version as string | undefined) ?? (req.body as any)?.version;
    if (expectedVersionRaw !== undefined && expectedVersionRaw !== null && expectedVersionRaw !== '') {
      const expectedVersion = parseInt(String(expectedVersionRaw), 10);
      if (!isNaN(expectedVersion) && expectedVersion !== existing.version) {
        return sendError(
          res,
          'CONFLICT',
          'This transaction was changed on another device. Refresh and try again.',
          409,
          { current: existing }
        );
      }
    }

    const deleted = transactionRepository.delete(id, req.user.id);
    if (!deleted) {
      return sendError(res, 'NOT_FOUND', 'Transaction not found or already deleted.', 404);
    }
    return sendSuccess(res, { message: 'Transaction deleted successfully.' });
  },
};
