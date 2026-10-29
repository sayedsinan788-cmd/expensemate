import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config';
import { queryOne } from '../config/database';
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

  // The JWT may outlive a role change or account deletion. Check the current
  // role in the database so demoted/deleted accounts cannot keep admin access
  // with an old token.
  const current = queryOne<{ role: string }>('SELECT role FROM users WHERE id = ?', [req.user.id]);
  if (!current || current.role !== 'admin') {
    return sendError(res, 'FORBIDDEN', 'Access restricted to administrators only.', 403);
  }

  req.user.role = 'admin';
  next();
}
