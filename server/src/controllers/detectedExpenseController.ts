import { Request, Response } from 'express';
import { detectedExpenseRepository } from '../repositories/detectedExpenseRepository';
import { detectionService, IngestDetectionPayload } from '../services/detectionService';
import { sendSuccess, sendError } from '../utils/response';
import type { DetectionStatus } from '../repositories/detectedExpenseRepository';

const VALID_STATUSES: DetectionStatus[] = ['pending_review', 'confirmed', 'dismissed'];

function handleServiceError(res: Response, err: any) {
  const message: string = err?.message || 'Unexpected error.';
  if (message.startsWith('VALIDATION:')) {
    return sendError(res, 'VALIDATION_ERROR', `Invalid ${message.split(':')[1]}.`, 400);
  }
  if (message === 'NOT_FOUND') {
    return sendError(res, 'NOT_FOUND', 'Detected expense not found.', 404);
  }
  if (message.startsWith('CONFLICT:')) {
    return sendError(res, 'CONFLICT', message.split(':')[1].replace(/_/g, ' '), 409);
  }
  return sendError(res, 'DETECTION_ERROR', message, 500);
}

export const detectedExpenseController = {
  list(req: Request, res: Response) {
    if (!req.user) return sendError(res, 'UNAUTHORIZED', 'Authentication required.', 401);

    const statusParam = req.query.status as string | undefined;
    if (statusParam && !VALID_STATUSES.includes(statusParam as DetectionStatus)) {
      return sendError(res, 'VALIDATION_ERROR', 'Invalid status filter.', 400);
    }

    const detected = detectedExpenseRepository.find(req.user.id, statusParam as DetectionStatus | undefined);
    const counts = detectedExpenseRepository.countByStatus(req.user.id);
    return sendSuccess(res, { detected, counts });
  },

  getById(req: Request, res: Response) {
    if (!req.user) return sendError(res, 'UNAUTHORIZED', 'Authentication required.', 401);

    const id = parseInt(req.params.id, 10);
    const record = detectedExpenseRepository.findByIdAndUser(id, req.user.id);
    if (!record) return sendError(res, 'NOT_FOUND', 'Detected expense not found.', 404);
    return sendSuccess(res, record);
  },

  /**
   * Ingest a sanitized detection from the device. The client may not supply a
   * user id; ownership is taken exclusively from the authenticated session.
   */
  create(req: Request, res: Response) {
    if (!req.user) return sendError(res, 'UNAUTHORIZED', 'Authentication required.', 401);

    // Reject any attempt to smuggle raw notification content or identity.
    if (req.body && (req.body.user_id !== undefined || req.body.raw_text !== undefined || req.body.text !== undefined)) {
      return sendError(
        res,
        'VALIDATION_ERROR',
        'Only sanitized detection fields may be submitted (no user_id or raw notification text).',
        400
      );
    }

    try {
      const { record, created } = detectionService.ingest(req.user.id, req.body as IngestDetectionPayload);
      return sendSuccess(res, { detected: record, created }, created ? 201 : 200);
    } catch (err) {
      return handleServiceError(res, err);
    }
  },

  update(req: Request, res: Response) {
    if (!req.user) return sendError(res, 'UNAUTHORIZED', 'Authentication required.', 401);

    const id = parseInt(req.params.id, 10);
    const { amount, merchant, transaction_date, category_id, payment_method } = req.body;

    try {
      const updated = detectionService.update(req.user.id, id, {
        amount: amount !== undefined ? parseFloat(amount) : undefined,
        merchant,
        transaction_date,
        category_id: category_id !== undefined && category_id !== null ? parseInt(category_id, 10) : undefined,
        payment_method,
      });
      return sendSuccess(res, updated);
    } catch (err) {
      return handleServiceError(res, err);
    }
  },

  confirm(req: Request, res: Response) {
    if (!req.user) return sendError(res, 'UNAUTHORIZED', 'Authentication required.', 401);

    const id = parseInt(req.params.id, 10);
    const { amount, merchant, transaction_date, category_id, payment_method, description } = req.body || {};

    try {
      const result = detectionService.confirm(req.user.id, id, {
        amount: amount !== undefined ? parseFloat(amount) : undefined,
        merchant,
        transaction_date,
        category_id: category_id !== undefined && category_id !== null ? parseInt(category_id, 10) : undefined,
        payment_method,
        description,
      });
      return sendSuccess(res, result);
    } catch (err) {
      return handleServiceError(res, err);
    }
  },

  dismiss(req: Request, res: Response) {
    if (!req.user) return sendError(res, 'UNAUTHORIZED', 'Authentication required.', 401);

    const id = parseInt(req.params.id, 10);
    try {
      const record = detectionService.dismiss(req.user.id, id);
      return sendSuccess(res, record);
    } catch (err) {
      return handleServiceError(res, err);
    }
  },

  remove(req: Request, res: Response) {
    if (!req.user) return sendError(res, 'UNAUTHORIZED', 'Authentication required.', 401);

    const id = parseInt(req.params.id, 10);
    const deleted = detectedExpenseRepository.delete(id, req.user.id);
    if (!deleted) return sendError(res, 'NOT_FOUND', 'Detected expense not found.', 404);
    return sendSuccess(res, { message: 'Detected expense deleted successfully.' });
  },

  /** Clears locally retained detection records (pending and dismissed). */
  clear(req: Request, res: Response) {
    if (!req.user) return sendError(res, 'UNAUTHORIZED', 'Authentication required.', 401);

    const pendingDeleted = detectedExpenseRepository.deleteByStatus(req.user.id, 'pending_review');
    const dismissedDeleted = detectedExpenseRepository.deleteByStatus(req.user.id, 'dismissed');
    return sendSuccess(res, { cleared: pendingDeleted + dismissedDeleted });
  },
};
