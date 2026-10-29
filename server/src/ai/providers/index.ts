import { AIProvider, AIProviderError } from './aiProvider';
import { GeminiProvider } from './geminiProvider';
import { OpenAIProvider } from './openaiProvider';
import { MockFinancialProvider } from './mockProvider';
import { config } from '../../config';
import { logger } from '../../utils/logger';

export function getAIProvider(): AIProvider {
  // Explicit opt-in for offline demos/tests. Production defaults to Gemini.
  if (config.aiProvider === 'mock') {
    logger.info('Using ExpenseMate local mock assistant (AI_PROVIDER=mock).');
    return new MockFinancialProvider();
  }

  if (config.aiProvider === 'openai') {
    if (!config.aiApiKey || !config.aiApiKey.trim()) {
      throw new AIProviderError(
        'AI_NOT_CONFIGURED',
        'The AI assistant is not configured yet. Add an API key on the server and restart it.',
        503
      );
    }
    logger.info(`Using OpenAI provider (${config.aiModel})`);
    return new OpenAIProvider(config.aiApiKey, config.aiModel, {
      timeoutMs: config.aiTimeoutMs,
    });
  }

  if (!config.geminiApiKey || !config.geminiApiKey.trim()) {
    throw new AIProviderError(
      'AI_NOT_CONFIGURED',
      'The AI assistant is not configured yet. Add GEMINI_API_KEY on the server and restart it.',
      503
    );
  }

  logger.info(`Using Google Gemini provider (${config.aiModel})`);
  return new GeminiProvider(config.geminiApiKey, config.aiModel, {
    timeoutMs: config.aiTimeoutMs,
  });
}

export { AIProvider, AIProviderError };
