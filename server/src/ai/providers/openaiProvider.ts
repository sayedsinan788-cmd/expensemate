import { AIProvider } from './aiProvider';
import { FINANCIAL_ASSISTANT_SYSTEM_INSTRUCTION } from '../prompts/financialPrompts';

export class OpenAIProvider implements AIProvider {
  name = 'OpenAI';
  private apiKey: string;
  private model: string;

  constructor(apiKey: string, model = 'gpt-4o-mini') {
    this.apiKey = apiKey;
    this.model = model;
  }

  async generateReply(message: string): Promise<string> {
    if (!this.apiKey) {
      throw new Error('OpenAI API key is not configured.');
    }

    const endpoint = 'https://api.openai.com/v1/chat/completions';

    const body = {
      model: this.model,
      messages: [
        {
          role: 'system',
          content: FINANCIAL_ASSISTANT_SYSTEM_INSTRUCTION,
        },
        {
          role: 'user',
          content: message,
        },
      ],
      temperature: 0.7,
      max_tokens: 800,
    };

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const errText = await response.text();
      let errorMsg = `OpenAI API error (Status ${response.status})`;
      try {
        const parsed = JSON.parse(errText);
        if (parsed.error && parsed.error.message) {
          errorMsg = parsed.error.message;
        }
      } catch (_) {}
      throw new Error(errorMsg);
    }

    const data: any = await response.json();
    const reply = data.choices?.[0]?.message?.content;

    if (!reply) {
      throw new Error('OpenAI API returned an empty response.');
    }

    return reply.trim();
  }
}
