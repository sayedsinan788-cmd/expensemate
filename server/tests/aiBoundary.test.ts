import { describe, it, expect, vi } from 'vitest';
import { MockFinancialProvider } from '../src/ai/providers/mockProvider';
import { FINANCIAL_ASSISTANT_SYSTEM_INSTRUCTION } from '../src/ai/prompts/financialPrompts';
import { GeminiProvider } from '../src/ai/providers/geminiProvider';
import { AIProviderError } from '../src/ai/providers/aiProvider';

describe('AI Isolation Boundary & Security Verification', () => {
  it('system prompt includes strict financial data isolation instructions', () => {
    expect(FINANCIAL_ASSISTANT_SYSTEM_INSTRUCTION).toContain('ONLY on the message the user submits');
    expect(FINANCIAL_ASSISTANT_SYSTEM_INSTRUCTION).toContain('Do not claim to know the user\'s actual financial records');
    expect(FINANCIAL_ASSISTANT_SYSTEM_INSTRUCTION).toContain('Do not execute transactions');
  });

  it('mock provider processes only user supplied message string and provides educational tips', async () => {
    const provider = new MockFinancialProvider();
    const reply = await provider.generateReply('I want to save ₹5,000 each month from my stipend.');

    expect(reply).toBeDefined();
    expect(reply).toContain('50/30/20');
    expect(reply.toLowerCase()).toContain('emergency fund');
    expect(reply).toContain('not formal financial advice');
  });

  it('AI provider interface accepts only message string and has no database access methods', () => {
    const provider = new MockFinancialProvider();
    expect((provider as any).getTransactions).toBeUndefined();
    expect((provider as any).getDatabase).toBeUndefined();
    expect((provider as any).getBudgets).toBeUndefined();
  });

  it('Gemini provider requires a server-side API key and never reads financial data', () => {
    expect(() => new GeminiProvider('')).toThrow(AIProviderError);
    expect(() => new GeminiProvider('   ')).toThrow(AIProviderError);

    const provider = new GeminiProvider('test-key');
    expect((provider as any).getTransactions).toBeUndefined();
  });
});
