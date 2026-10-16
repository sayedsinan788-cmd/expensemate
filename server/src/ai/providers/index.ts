import { AIProvider } from './aiProvider';
import { GeminiProvider } from './geminiProvider';
import { OpenAIProvider } from './openaiProvider';
import { MockFinancialProvider } from './mockProvider';
import { config } from '../../config';
import { logger } from '../../utils/logger';

export function getAIProvider(): AIProvider {
  if (config.aiApiKey && config.aiApiKey.trim() !== '') {
    if (config.aiProvider === 'openai') {
      logger.info(`Using OpenAI provider (${config.aiModel})`);
      return new OpenAIProvider(config.aiApiKey, config.aiModel);
    }
    logger.info(`Using Google Gemini provider (${config.aiModel})`);
    return new GeminiProvider(config.aiApiKey, config.aiModel);
  }

  logger.info('No external AI_API_KEY configured. Using ExpenseMate Educational Mock Assistant.');
  return new MockFinancialProvider();
}

export { AIProvider };
