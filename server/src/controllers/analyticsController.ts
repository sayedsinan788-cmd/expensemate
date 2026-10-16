import { Request, Response } from 'express';
import { analyticsService } from '../services/analyticsService';
import { sendSuccess, sendError } from '../utils/response';

export const analyticsController = {
  getSummary(req: Request, res: Response) {
    if (!req.user) return sendError(res, 'UNAUTHORIZED', 'Authentication required.', 401);

    const { startDate, endDate } = req.query;
    const summary = analyticsService.getSummary(
      req.user.id,
      startDate as string | undefined,
      endDate as string | undefined
    );
    return sendSuccess(res, summary);
  },

  getCategoryBreakdown(req: Request, res: Response) {
    if (!req.user) return sendError(res, 'UNAUTHORIZED', 'Authentication required.', 401);

    const { type = 'expense', startDate, endDate } = req.query;
    const breakdown = analyticsService.getCategoryBreakdown(
      req.user.id,
      type as 'income' | 'expense',
      startDate as string | undefined,
      endDate as string | undefined
    );
    return sendSuccess(res, breakdown);
  },

  getTrends(req: Request, res: Response) {
    if (!req.user) return sendError(res, 'UNAUTHORIZED', 'Authentication required.', 401);

    const trends = analyticsService.getMonthlyTrends(req.user.id);
    return sendSuccess(res, trends);
  },
};
