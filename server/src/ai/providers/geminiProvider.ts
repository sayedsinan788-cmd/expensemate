import { GoogleGenAI, ApiError, type Content } from '@google/genai';
import { AIProvider, AIProviderError, AIChatTurn } from './aiProvider';
import { FINANCIAL_ASSISTANT_SYSTEM_INSTRUCTION } from '../prompts/financialPrompts';

export interface GeminiProviderOptions {
  timeoutMs?: number;
  /** Test seam: lets the provider use a deterministic fetch implementation. */
  fetchImpl?: typeof fetch;
}

const DEFAULT_TIMEOUT_MS = 30_000;
const MAX_OUTPUT_TOKENS = 1024;

export class GeminiProvider implements AIProvider {
  name = 'Google Gemini';
  readonly model: string;
  private client: GoogleGenAI;
  private timeoutMs: number;

  constructor(apiKey: string, model = 'gemini-flash-latest', options: GeminiProviderOptions = {}) {
    if (!apiKey || !apiKey.trim()) {
      throw new AIProviderError(
        'AI_NOT_CONFIGURED',
        'The AI assistant is not configured yet. Add GEMINI_API_KEY on the server and restart it.',
        503
      );
    }

    this.model = model || 'gemini-flash-latest';
    this.timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    this.client = new GoogleGenAI({
      apiKey,
      httpOptions: {
        timeout: this.timeoutMs,
        ...(options.fetchImpl ? { fetch: options.fetchImpl as any } : {}),
      },
    });
  }

  async generateReply(message: string, history: AIChatTurn[] = []): Promise<string> {
    if (!message || !message.trim()) {
      throw new AIProviderError('VALIDATION_ERROR', 'A message is required.', 400);
    }

    const contents: Content[] = history
      .filter((turn) => turn && turn.content && turn.content.trim())
      .map((turn) => ({
        role: turn.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: turn.content }],
      }));

    contents.push({
      role: 'user',
      parts: [{ text: message.trim() }],
    });

    try {
      const response = await this.client.models.generateContent({
        model: this.model,
        contents,
        config: {
          systemInstruction: FINANCIAL_ASSISTANT_SYSTEM_INSTRUCTION,
          temperature: 0.7,
          maxOutputTokens: MAX_OUTPUT_TOKENS,
        },
      });

      const reply = response.text?.trim();
      if (!reply) {
        throw new AIProviderError(
          'AI_EMPTY_RESPONSE',
          'The AI assistant could not generate a reply. Please rephrase your question and try again.',
          502
        );
      }

      return reply;
    } catch (err) {
      if (err instanceof AIProviderError) throw err;
      throw this.toSafeError(err);
    }
  }

  /**
   * Convert SDK/network failures into safe messages. Raw provider errors can
   * contain request details, so they are never returned to the browser.
   */
  private toSafeError(err: unknown): AIProviderError {
    const name = err instanceof Error ? err.name : '';
    const status = err instanceof ApiError ? err.status : undefined;
    const rawMessage = err instanceof Error ? err.message.toLowerCase() : '';

    if (name === 'RequestTimeoutError' || name === 'TimeoutError' || name === 'AbortError') {
      return new AIProviderError(
        'AI_TIMEOUT',
        'The AI assistant took too long to respond. Please try again.',
        504
      );
    }

    if (status === 429) {
      return new AIProviderError(
        'AI_RATE_LIMITED',
        'The AI assistant is receiving too many requests right now. Please wait a moment and try again.',
        429
      );
    }

    if (
      status === 401 ||
      status === 403 ||
      (status === 400 &&
        (rawMessage.includes('api key') ||
          rawMessage.includes('api_key') ||
          rawMessage.includes('credential')))
    ) {
      return new AIProviderError(
        'AI_AUTH_ERROR',
        'The AI assistant is not configured correctly. Please check the server API key.',
        503
      );
    }

    if (status === 404) {
      return new AIProviderError(
        'AI_MODEL_UNAVAILABLE',
        'The configured AI model is unavailable. Please check the server model setting.',
        502
      );
    }

    if (status === 400) {
      return new AIProviderError(
        'AI_REQUEST_REJECTED',
        'The AI service could not process that message. Please rephrase it and try again.',
        400
      );
    }

    return new AIProviderError(
      'AI_UNAVAILABLE',
      'The AI assistant is temporarily unavailable. Please try again shortly.',
      502
    );
  }
}
