import { describe, it, expect, vi } from 'vitest';
import { GeminiProvider } from '../src/ai/providers/geminiProvider';
import { OpenAIProvider } from '../src/ai/providers/openaiProvider';
import { AIProviderError } from '../src/ai/providers/aiProvider';

function jsonResponse(body: unknown, status = 200, headers: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers },
  });
}

async function expectProviderError(
  promise: Promise<unknown>,
  code: string
): Promise<AIProviderError> {
  try {
    await promise;
  } catch (err) {
    expect(err).toBeInstanceOf(AIProviderError);
    expect((err as AIProviderError).code).toBe(code);
    return err as AIProviderError;
  }
  throw new Error(`Expected AIProviderError with code ${code}`);
}

describe('Gemini provider', () => {
  it('forwards only typed conversation turns to the model', async () => {
    const calls: Array<{ url: string; body: any; headers: any }> = [];
    const fetchImpl = vi.fn(async (input: any, init: any) => {
      calls.push({
        url: String(input),
        body: JSON.parse(String(init?.body)),
        headers: init?.headers,
      });
      return jsonResponse({
        candidates: [{ content: { parts: [{ text: 'Here is some guidance.' }] } }],
      });
    });

    const provider = new GeminiProvider('server-key', 'gemini-test', {
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });

    const reply = await provider.generateReply('What about next month?', [
      { role: 'user', content: 'I earn 50000 per month.' },
      { role: 'assistant', content: 'Consider the 50/30/20 rule.' },
    ]);

    expect(reply).toBe('Here is some guidance.');
    expect(calls).toHaveLength(1);
    expect(calls[0].body.contents).toEqual([
      { role: 'user', parts: [{ text: 'I earn 50000 per month.' }] },
      { role: 'model', parts: [{ text: 'Consider the 50/30/20 rule.' }] },
      { role: 'user', parts: [{ text: 'What about next month?' }] },
    ]);
    expect(calls[0].url).not.toContain('server-key');
  });

  it('maps authentication failures to a safe provider error', async () => {
    const fetchImpl = vi.fn(async () =>
      jsonResponse({ error: { message: 'API key not valid' } }, 401)
    );
    const provider = new GeminiProvider('bad-key', 'gemini-test', {
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });

    const error = await expectProviderError(provider.generateReply('Hello'), 'AI_AUTH_ERROR');
    expect(error.message).not.toContain('API key not valid');
  });

  it('maps empty model responses to AI_EMPTY_RESPONSE', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ candidates: [] }));
    const provider = new GeminiProvider('server-key', 'gemini-test', {
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });

    await expectProviderError(provider.generateReply('Hello'), 'AI_EMPTY_RESPONSE');
  });

  it('maps aborted requests to AI_TIMEOUT', async () => {
    const fetchImpl = vi.fn(async () => {
      const err = new Error('aborted');
      err.name = 'AbortError';
      throw err;
    });
    const provider = new GeminiProvider('server-key', 'gemini-test', {
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });

    await expectProviderError(provider.generateReply('Hello'), 'AI_TIMEOUT');
  });
});

describe('OpenAI provider', () => {
  it('forwards typed history and the current message only', async () => {
    const calls: any[] = [];
    const fetchImpl = vi.fn(async (_input: any, init: any) => {
      calls.push(JSON.parse(String(init?.body)));
      return jsonResponse({ choices: [{ message: { content: 'Try a smaller budget.' } }] });
    });

    const provider = new OpenAIProvider('server-key', 'gpt-test', {
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });

    const reply = await provider.generateReply('And savings?', [
      { role: 'user', content: 'I spend 20000 on rent.' },
      { role: 'assistant', content: 'That is 40% of your income.' },
    ]);

    expect(reply).toBe('Try a smaller budget.');
    expect(calls[0].messages.map((m: any) => m.role)).toEqual([
      'system',
      'user',
      'assistant',
      'user',
    ]);
    expect(calls[0].messages.at(-1)).toEqual({ role: 'user', content: 'And savings?' });
  });

  it('requires a key and rejects blank messages', async () => {
    expect(() => new OpenAIProvider('')).toThrow(AIProviderError);

    const provider = new OpenAIProvider('server-key', 'gpt-test', {
      fetchImpl: vi.fn() as unknown as typeof fetch,
    });
    await expectProviderError(provider.generateReply('   '), 'VALIDATION_ERROR');
  });

  it('maps rate limits with a retry-after value', async () => {
    const fetchImpl = vi.fn(async () =>
      jsonResponse({ error: { message: 'rate limited' } }, 429, { 'Retry-After': '42' })
    );
    const provider = new OpenAIProvider('server-key', 'gpt-test', {
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });

    const error = await expectProviderError(provider.generateReply('Hello'), 'AI_RATE_LIMITED');
    expect(error.statusCode).toBe(429);
    expect(error.retryAfterSeconds).toBe(42);
  });

  it('never leaks provider error text to the client', async () => {
    const fetchImpl = vi.fn(async () =>
      jsonResponse({ error: { message: 'secret internal detail' } }, 500)
    );
    const provider = new OpenAIProvider('server-key', 'gpt-test', {
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });

    const error = await expectProviderError(provider.generateReply('Hello'), 'AI_UNAVAILABLE');
    expect(error.message).not.toContain('secret internal detail');
  });
});
