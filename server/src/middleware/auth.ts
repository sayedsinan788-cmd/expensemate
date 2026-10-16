import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config';
import { sendError } from '../utils/response';

export interface AuthenticatedUser {
  id: number;
  email: string;
  name: string;
  role: 'user' | 'admin';
  currency: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return sendError(res, 'UNAUTHORIZED', 'Authentication token required.', 401);
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, config.jwtSecret) as AuthenticatedUser;
    req.user = decoded;
    next();
  } catch (err) {
    return sendError(res, 'INVALID_TOKEN', 'Token is expired or invalid.', 401);
  }
}

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (!req.user) {
    return sendError(res, 'UNAUTHORIZED', 'Authentication required.', 401);
  }

  if (req.user.role !== 'admin') {
    return sendError(res, 'FORBIDDEN', 'Access restricted to administrators only.', 403);
  }

  next();
}
