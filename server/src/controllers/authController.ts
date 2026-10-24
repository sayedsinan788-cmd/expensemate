import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { authService } from '../services/authService';
import { userRepository } from '../repositories/userRepository';
import { sendSuccess, sendError } from '../utils/response';

export const authController = {
  async register(req: Request, res: Response) {
    try {
      const result = await authService.register(req.body);
      return sendSuccess(res, result, 201);
    } catch (err: any) {
      const code = err.message.includes('already exists') ? 'EMAIL_CONFLICT' : 'VALIDATION_ERROR';
      const status = code === 'EMAIL_CONFLICT' ? 409 : 400;
      return sendError(res, code, err.message, status);
    }
  },

  async login(req: Request, res: Response) {
    try {
      const result = await authService.login(req.body);
      return sendSuccess(res, result);
    } catch (err: any) {
      if (err.code === 'ROLE_MISMATCH') {
        return sendError(res, 'ROLE_MISMATCH', err.message, 403);
      }
      return sendError(res, 'INVALID_CREDENTIALS', err.message, 401);
    }
  },

  async me(req: Request, res: Response) {
    if (!req.user) {
      return sendError(res, 'UNAUTHORIZED', 'Not authenticated.', 401);
    }
    const user = userRepository.findById(req.user.id);
    if (!user) {
      return sendError(res, 'NOT_FOUND', 'User not found.', 404);
    }
    return sendSuccess(res, authService.sanitizeUser(user));
  },

  async updateProfile(req: Request, res: Response) {
    if (!req.user) {
      return sendError(res, 'UNAUTHORIZED', 'Not authenticated.', 401);
    }
    const { name, currency } = req.body;
    const updated = userRepository.update(req.user.id, { name, currency });
    if (!updated) {
      return sendError(res, 'NOT_FOUND', 'User not found.', 404);
    }
    return sendSuccess(res, authService.sanitizeUser(updated));
  },

  async updatePassword(req: Request, res: Response) {
    if (!req.user) {
      return sendError(res, 'UNAUTHORIZED', 'Not authenticated.', 401);
    }
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return sendError(res, 'VALIDATION_ERROR', 'Current password and new password are required.', 400);
    }
    if (newPassword.length < 6) {
      return sendError(res, 'VALIDATION_ERROR', 'New password must be at least 6 characters.', 400);
    }

    const user = userRepository.findById(req.user.id);
    if (!user) {
      return sendError(res, 'NOT_FOUND', 'User not found.', 404);
    }

    const isMatch = bcrypt.compareSync(currentPassword, user.password_hash);
    if (!isMatch) {
      return sendError(res, 'INVALID_CREDENTIALS', 'Incorrect current password.', 400);
    }

    const salt = bcrypt.genSaltSync(10);
    const password_hash = bcrypt.hashSync(newPassword, salt);
    userRepository.update(req.user.id, { password_hash });

    return sendSuccess(res, { message: 'Password updated successfully.' });
  },

  logout(req: Request, res: Response) {
    return sendSuccess(res, { message: 'Logged out successfully.' });
  },

  async forgotPassword(req: Request, res: Response) {
    try {
      const { email } = req.body;
      const origin = (req.headers.origin || req.headers.referer || '').toString().replace(/\/+$/, '');
      const result = await authService.forgotPassword(email, origin);
      return sendSuccess(res, result);
    } catch (err: any) {
      return sendError(res, 'VALIDATION_ERROR', err.message, 400);
    }
  },

  async verifyResetToken(req: Request, res: Response) {
    try {
      const token = (req.body.token || req.query.token || '').toString();
      const result = authService.verifyResetToken(token);
      return sendSuccess(res, result);
    } catch (err: any) {
      return sendError(res, 'INVALID_TOKEN', err.message, 400);
    }
  },

  async resetPassword(req: Request, res: Response) {
    try {
      const { token, newPassword } = req.body;
      const result = await authService.resetPassword(token, newPassword);
      return sendSuccess(res, result);
    } catch (err: any) {
      return sendError(res, 'RESET_FAILED', err.message, 400);
    }
  },
};
