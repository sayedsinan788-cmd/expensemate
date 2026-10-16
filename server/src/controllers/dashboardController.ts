import { Request, Response } from 'express';
import { dashboardService } from '../services/dashboardService';
import { sendSuccess, sendError } from '../utils/response';

export const dashboardController = {
  getSummary(req: Request, res: Response) {
    if (!req.user) {
      return sendError(res, 'UNAUTHORIZED', 'Authentication required.', 401);
    }
    const summary = dashboardService.getSummary(req.user.id);
    return sendSuccess(res, summary);
  },
};
