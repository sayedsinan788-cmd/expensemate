import { Request, Response, NextFunction } from 'express';
import { sendError } from '../utils/response';
import { logger } from '../utils/logger';

export function errorHandler(
  err: any,
  req: Request,
  res: Response,
  next: NextFunction
) {
  logger.error(`Unhandled error on ${req.method} ${req.path}`, err);

  // Avoid leaking stack traces or internal secrets
  const statusCode = err.statusCode || err.status || 500;
  const message =
    statusCode === 500
      ? 'An unexpected error occurred. Please try again later.'
      : err.message || 'Internal Server Error';

  const code = err.code || 'INTERNAL_SERVER_ERROR';

  return sendError(res, code, message, statusCode);
}
