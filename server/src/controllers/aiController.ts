import { Request, Response } from 'express';
import { getAIProvider } from '../ai/providers';
import { aiChatRepository } from '../repositories/aiChatRepository';
import { sendSuccess, sendError } from '../utils/response';
import { logger } from '../utils/logger';

export const aiController = {
  async chat(req: Request, res: Response) {
    if (!req.user) {
      return sendError(res, 'UNAUTHORIZED', 'Authentication required.', 401);
    }

    const { message, sessionId } = req.body;

    if (!message || typeof message !== 'string' || !message.trim()) {
      return sendError(res, 'VALIDATION_ERROR', 'A message string is required.', 400);
    }

    const trimmedMessage = message.trim();

    if (trimmedMessage.length > 2000) {
      return sendError(res, 'VALIDATION_ERROR', 'Message cannot exceed 2000 characters.', 400);
    }

    try {
      // 1. Manage chat session (isolated from financial database)
      let activeSessionId = sessionId ? parseInt(sessionId, 10) : undefined;
      if (!activeSessionId) {
        // Generate a concise session title from first 30 chars
        const titleSnippet = trimmedMessage.slice(0, 30) + (trimmedMessage.length > 30 ? '...' : '');
        const newSession = aiChatRepository.createSession(req.user.id, titleSnippet);
        activeSessionId = newSession.id;
      }

      // Record user message
      aiChatRepository.addMessage(activeSessionId, 'user', trimmedMessage);

      // 2. Obtain AI reply using isolated provider
      // Strictly pass ONLY the user's explicit message string!
      const provider = getAIProvider();
      const reply = await provider.generateReply(trimmedMessage);

      // Record assistant message
      aiChatRepository.addMessage(activeSessionId, 'assistant', reply);

      return sendSuccess(res, {
        sessionId: activeSessionId,
        provider: provider.name,
        reply,
      });
    } catch (err: any) {
      logger.error('Error generating AI reply:', err);
      return sendError(
        res,
        'AI_PROVIDER_ERROR',
        err.message || 'The AI assistant is temporarily unavailable. Please try again.',
        502
      );
    }
  },

  listSessions(req: Request, res: Response) {
    if (!req.user) return sendError(res, 'UNAUTHORIZED', 'Authentication required.', 401);

    const sessions = aiChatRepository.findSessionsByUser(req.user.id);
    return sendSuccess(res, sessions);
  },

  getSessionMessages(req: Request, res: Response) {
    if (!req.user) return sendError(res, 'UNAUTHORIZED', 'Authentication required.', 401);

    const sessionId = parseInt(req.params.id, 10);
    const messages = aiChatRepository.findMessagesBySession(sessionId, req.user.id);
    return sendSuccess(res, messages);
  },

  deleteSession(req: Request, res: Response) {
    if (!req.user) return sendError(res, 'UNAUTHORIZED', 'Authentication required.', 401);

    const sessionId = parseInt(req.params.id, 10);
    const deleted = aiChatRepository.deleteSession(sessionId, req.user.id);
    if (!deleted) {
      return sendError(res, 'NOT_FOUND', 'Session not found or already deleted.', 404);
    }
    return sendSuccess(res, { message: 'Chat session deleted successfully.' });
  },
};
