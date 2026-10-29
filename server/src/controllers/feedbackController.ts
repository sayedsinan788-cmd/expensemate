import { Request, Response } from 'express';
import { feedbackRepository, FeedbackType, FeedbackStatus } from '../repositories/feedbackRepository';
import { sendSuccess, sendError } from '../utils/response';
import { logger } from '../utils/logger';

const VALID_TYPES: FeedbackType[] = ['general', 'bug', 'feature', 'improvement'];
const VALID_STATUSES: FeedbackStatus[] = ['pending', 'reviewed', 'resolved'];
const MAX_MESSAGE_LENGTH = 2000;

export const feedbackController = {
  create(req: Request, res: Response) {
    if (!req.user) {
      return sendError(res, 'UNAUTHORIZED', 'Authentication required.', 401);
    }

    const { type = 'general', rating, message } = req.body || {};

    if (!message || typeof message !== 'string' || !message.trim()) {
      return sendError(res, 'VALIDATION_ERROR', 'A feedback message is required.', 400);
    }

    const trimmed = message.trim();
    if (trimmed.length > MAX_MESSAGE_LENGTH) {
      return sendError(
        res,
        'VALIDATION_ERROR',
        `Message cannot exceed ${MAX_MESSAGE_LENGTH} characters.`,
        400
      );
    }

    const normalizedType: FeedbackType = VALID_TYPES.includes(type as FeedbackType)
      ? (type as FeedbackType)
      : 'general';

    let numericRating: number | null = null;
    if (rating !== undefined && rating !== null) {
      const parsed = Number(rating);
      if (Number.isInteger(parsed) && parsed >= 1 && parsed <= 5) {
        numericRating = parsed;
      }
    }

    try {
      const feedback = feedbackRepository.create(req.user.id, {
        type: normalizedType,
        rating: numericRating,
        message: trimmed,
      });

      logger.info('User feedback submitted', {
        userId: req.user.id,
        feedbackId: feedback.id,
        type: normalizedType,
      });

      return sendSuccess(res, feedback, 201);
    } catch (err: any) {
      logger.error('Failed to create feedback:', err);
      return sendError(res, 'INTERNAL_ERROR', 'Could not save your feedback. Please try again.', 500);
    }
  },

  getMyFeedback(req: Request, res: Response) {
    if (!req.user) {
      return sendError(res, 'UNAUTHORIZED', 'Authentication required.', 401);
    }

    try {
      const feedbacks = feedbackRepository.findByUser(req.user.id);
      return sendSuccess(res, feedbacks);
    } catch (err: any) {
      logger.error('Failed to get user feedback:', err);
      return sendError(res, 'INTERNAL_ERROR', 'Failed to retrieve feedback.', 500);
    }
  },

  adminList(req: Request, res: Response) {
    try {
      const { status, type, search } = req.query as { status?: string; type?: string; search?: string };
      const feedbacks = feedbackRepository.findAll({ status, type, search });
      return sendSuccess(res, feedbacks);
    } catch (err: any) {
      logger.error('Failed to list admin feedback:', err);
      return sendError(res, 'INTERNAL_ERROR', 'Failed to retrieve feedback list.', 500);
    }
  },

  adminUpdateStatus(req: Request, res: Response) {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id) || id <= 0) {
      return sendError(res, 'VALIDATION_ERROR', 'Invalid feedback id.', 400);
    }

    const { status, admin_notes } = req.body || {};
    if (!status || !VALID_STATUSES.includes(status as FeedbackStatus)) {
      return sendError(
        res,
        'VALIDATION_ERROR',
        `Status must be one of: ${VALID_STATUSES.join(', ')}.`,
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

  adminDelete(req: Request, res: Response) {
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

