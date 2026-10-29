import { AIProvider, AIProviderError, AIChatTurn } from './aiProvider';
import { FINANCIAL_ASSISTANT_SYSTEM_INSTRUCTION } from '../prompts/financialPrompts';

export interface OpenAIProviderOptions {
  timeoutMs?: number;
  /** Test seam: lets the provider use a deterministic fetch implementation. */
  fetchImpl?: typeof fetch;
}

const DEFAULT_TIMEOUT_MS = 30_000;
const MAX_OUTPUT_TOKENS = 1024;

export class OpenAIProvider implements AIProvider {
  name = 'OpenAI';
  readonly model: string;
  private apiKey: string;
  private timeoutMs: number;
  private fetchImpl: typeof fetch;

  constructor(apiKey: string, model = 'gpt-4o-mini', options: OpenAIProviderOptions = {}) {
    if (!apiKey || !apiKey.trim()) {
      throw new AIProviderError(
        'AI_NOT_CONFIGURED',
        'The AI assistant is not configured yet. Add an API key on the server and restart it.',
        503
      );
    }

    this.apiKey = apiKey;
    this.model = model || 'gpt-4o-mini';
    this.timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    this.fetchImpl = options.fetchImpl ?? fetch;
  }

  async generateReply(message: string, history: AIChatTurn[] = []): Promise<string> {
    if (!message || !message.trim()) {
      throw new AIProviderError('VALIDATION_ERROR', 'A message is required.', 400);
    }

    const endpoint = 'https://api.openai.com/v1/chat/completions';

    const messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }> = [
      {
        role: 'system',
        content: FINANCIAL_ASSISTANT_SYSTEM_INSTRUCTION,
      },
      ...history
        .filter((turn) => turn && turn.content && turn.content.trim())
        .map((turn) => ({
          role: turn.role === 'assistant' ? ('assistant' as const) : ('user' as const),
          content: turn.content.trim().slice(0, 2000),
        })),
      {
        role: 'user',
        content: message.trim(),
      },
    ];

    const body = {
      model: this.model,
      messages,
      temperature: 0.7,
      max_tokens: MAX_OUTPUT_TOKENS,
    };

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeoutMs);

    try {
      const response = await this.fetchImpl(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      });

      if (!response.ok) {
        throw this.toStatusError(response.status, response.headers.get('retry-after'));
      }

      const data: any = await response.json();
      const reply = data.choices?.[0]?.message?.content;

      if (typeof reply !== 'string' || !reply.trim()) {
        throw new AIProviderError(
          'AI_EMPTY_RESPONSE',
          'The AI assistant could not generate a reply. Please rephrase your question and try again.',
          502
        );
      }

      return reply.trim();
    } catch (err) {
      if (err instanceof AIProviderError) throw err;
      throw this.toSafeError(err);
    } finally {
      clearTimeout(timeoutId);
    }
  }

  /**
   * Convert SDK/network failures into safe messages. Raw provider errors can
   * contain request details, so they are never returned to the browser.
   */
  private toSafeError(err: unknown): AIProviderError {
    const name = err instanceof Error ? err.name : '';

    if (name === 'AbortError' || name === 'TimeoutError' || name === 'RequestTimeoutError') {
      return new AIProviderError(
        'AI_TIMEOUT',
        'The AI assistant took too long to respond. Please try again.',
        504
      );
    }

    return new AIProviderError(
      'AI_UNAVAILABLE',
      'The AI assistant is temporarily unavailable. Please try again shortly.',
      502
    );
  }

  private toStatusError(status: number, retryAfterHeader: string | null): AIProviderError {
    if (status === 429) {
      const retryAfter = parseInt(retryAfterHeader || '', 10);

      return new AIProviderError(
        'AI_RATE_LIMITED',
        'The AI assistant is receiving too many requests right now. Please wait a moment and try again.',
        429,
        Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter : undefined
      );
    }

    if (status === 401 || status === 403) {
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
