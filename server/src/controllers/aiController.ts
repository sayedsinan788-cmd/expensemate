import { Request, Response } from 'express';
import { getAIProvider } from '../ai/providers';
import { AIProviderError, AIChatTurn } from '../ai/providers/aiProvider';
import { aiChatRepository } from '../repositories/aiChatRepository';
import { financialContextService } from '../services/financialContextService';
import { buildPersonalizedSystemInstruction } from '../ai/prompts/financialPrompts';
import { sendSuccess, sendError } from '../utils/response';
import { logger } from '../utils/logger';

const MAX_MESSAGE_LENGTH = 2000;
const MAX_CONTEXT_MESSAGES = 12;
const MAX_CONTEXT_CHARS = 12_000;

function parseSessionId(value: unknown): number | null | undefined {
  if (value === undefined || value === null || value === '') return undefined;
  if (typeof value === 'number' && Number.isInteger(value) && value > 0) return value;
  if (typeof value === 'string' && /^\d+$/.test(value.trim())) {
    const parsed = Number(value.trim());
    return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
  }
  return null;
}

/**
 * Build the smallest useful conversation window from previous chat turns.
 */
function buildConversationContext(messages: { role: 'user' | 'assistant'; content: string }[]): AIChatTurn[] {
  const recent = messages.slice(-MAX_CONTEXT_MESSAGES);
  const context: AIChatTurn[] = [];
  let totalChars = 0;

  for (let i = recent.length - 1; i >= 0; i -= 1) {
    const content = recent[i].content.trim().slice(0, MAX_MESSAGE_LENGTH);
    if (!content) continue;
    if (totalChars + content.length > MAX_CONTEXT_CHARS && context.length > 0) break;
    totalChars += content.length;
    context.unshift({ role: recent[i].role, content });
  }

  return context;
}

function safeAIError(err: unknown): AIProviderError {
  if (err instanceof AIProviderError) return err;
  return new AIProviderError(
    'AI_UNAVAILABLE',
    'The AI assistant is temporarily unavailable. Please try again shortly.',
    502
  );
}

export const aiController = {
  async chat(req: Request, res: Response) {
    if (!req.user) {
      return sendError(res, 'UNAUTHORIZED', 'Authentication required.', 401);
    }

    const { message, sessionId } = req.body || {};

    if (!message || typeof message !== 'string' || !message.trim()) {
      return sendError(res, 'VALIDATION_ERROR', 'A message string is required.', 400);
    }

    const trimmedMessage = message.trim();

    if (trimmedMessage.length > MAX_MESSAGE_LENGTH) {
      return sendError(
        res,
        'VALIDATION_ERROR',
        `Message cannot exceed ${MAX_MESSAGE_LENGTH} characters.`,
        400
      );
    }

    const requestedSessionId = parseSessionId(sessionId);
    if (requestedSessionId === null) {
      return sendError(res, 'VALIDATION_ERROR', 'Invalid chat session id.', 400);
    }

    let activeSessionId: number | undefined;

    try {
      // Fail fast if the server has no usable provider/API key, before writing
      // anything to the chat history.
      const provider = getAIProvider();

      if (requestedSessionId) {
        const ownedSession = aiChatRepository.findSessionById(requestedSessionId, req.user.id);
        if (!ownedSession) {
          return sendError(res, 'NOT_FOUND', 'Chat session not found.', 404);
        }
        activeSessionId = ownedSession.id;
      }

      let history: AIChatTurn[] = [];
      if (activeSessionId) {
        history = buildConversationContext(
          aiChatRepository.findRecentMessagesBySession(
            activeSessionId,
            req.user.id,
            MAX_CONTEXT_MESSAGES
          )
        );
      } else {
        const titleSnippet =
          trimmedMessage.slice(0, 30) + (trimmedMessage.length > 30 ? '...' : '');
        const newSession = aiChatRepository.createSession(req.user.id, titleSnippet);
        activeSessionId = newSession.id;
      }

      // Persist the user's message after capturing prior context
      aiChatRepository.addMessage(activeSessionId, 'user', trimmedMessage);

      // Server-side financial isolation: Strictly use req.user.id
      const userCurrency = (req.user as any).currency || '₹';
      const financialSummary = financialContextService.getFinancialSummary(
        req.user.id,
        userCurrency
      );

      const systemInstruction = buildPersonalizedSystemInstruction(
        financialSummary.text,
        userCurrency
      );

      const reply = await provider.generateReply(trimmedMessage, history, systemInstruction);

      aiChatRepository.addMessage(activeSessionId, 'assistant', reply);

      return sendSuccess(res, {
        sessionId: activeSessionId,
        provider: provider.name,
        reply,
        financialContextAttached: true,
        metrics: financialSummary.metrics,
      });
    } catch (err) {
      const safe = safeAIError(err);

      // Safe metadata only: never log chat text, message bodies, or API keys.
      logger.warn('AI chat request failed', {
        code: safe.code,
        statusCode: safe.statusCode,
        userId: req.user.id,
        sessionId: activeSessionId ?? null,
      });

      if (safe.code === 'AI_RATE_LIMITED') {
        res.setHeader('Retry-After', String(safe.retryAfterSeconds ?? 30));
      }

      return sendError(res, safe.code, safe.message, safe.statusCode);
    }
  },

  getFinancialContext(req: Request, res: Response) {
    if (!req.user) return sendError(res, 'UNAUTHORIZED', 'Authentication required.', 401);

    const userCurrency = (req.user as any).currency || '₹';
    const summary = financialContextService.getFinancialSummary(
      req.user.id,
      userCurrency
    );

    return sendSuccess(res, summary);
  },

  listSessions(req: Request, res: Response) {
    if (!req.user) return sendError(res, 'UNAUTHORIZED', 'Authentication required.', 401);

    const sessions = aiChatRepository.findSessionsByUser(req.user.id);
    return sendSuccess(res, sessions);
  },

  getSessionMessages(req: Request, res: Response) {
    if (!req.user) return sendError(res, 'UNAUTHORIZED', 'Authentication required.', 401);

    const sessionId = parseSessionId(req.params.id);
    if (!sessionId) {
      return sendError(res, 'VALIDATION_ERROR', 'Invalid chat session id.', 400);
    }

    const messages = aiChatRepository.findMessagesBySession(sessionId, req.user.id);
    return sendSuccess(res, messages);
  },

  deleteSession(req: Request, res: Response) {
    if (!req.user) return sendError(res, 'UNAUTHORIZED', 'Authentication required.', 401);

    const sessionId = parseSessionId(req.params.id);
    if (!sessionId) {
      return sendError(res, 'VALIDATION_ERROR', 'Invalid chat session id.', 400);
    }

    const deleted = aiChatRepository.deleteSession(sessionId, req.user.id);
    if (!deleted) {
      return sendError(res, 'NOT_FOUND', 'Session not found or already deleted.', 404);
    }
    return sendSuccess(res, { message: 'Chat session deleted successfully.' });
  },
};
