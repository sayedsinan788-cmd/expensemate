import { AIProvider, AIChatTurn } from './aiProvider';

export class MockFinancialProvider implements AIProvider {
  name = 'ExpenseMate Educational Assistant (Local Demo)';

  async generateReply(message: string, _history: AIChatTurn[] = []): Promise<string> {
    const lower = message.toLowerCase();

    // Educational budgeting advice
    if (lower.includes('save') || lower.includes('saving') || lower.includes('plan')) {
      return (
        'Here is a simple, structured approach to savings based on what you shared:\n\n' +
        '1. **The 50/30/20 Guideline:**\n' +
        '   - **50% Needs:** Essential rent, groceries, transit, utility bills.\n' +
        '   - **30% Wants:** Dining out, subscriptions, personal leisure.\n' +
        '   - **20% Savings:** Emergency fund buffer and goal-specific targets.\n\n' +
        '2. **Actionable Steps:**\n' +
        '   - Establish an emergency fund covering at least 1–3 months of baseline living costs.\n' +
        '   - Automate a dedicated transfer to your savings on the day your income arrives.\n' +
        '   - Review recurring discretionary expenses weekly to catch avoidable micro-spending.\n\n' +
        '*Note: This is general educational guidance for demonstration purposes and not formal financial advice.*'
      );
    }

    if (lower.includes('invest') || lower.includes('stock') || lower.includes('mutual')) {
      return (
        'When considering investments as an individual, keep these fundamental concepts in mind:\n\n' +
        '• **Emergency First:** Never invest money you might need within the next 3 to 6 months. Maintain liquidity in a high-yield savings account or liquid fund first.\n' +
        '• **Index Funds & Diversification:** Low-cost index funds or broad ETFs offer diversified exposure without the volatility of single-stock speculation.\n' +
        '• **Compound Interest:** Consistency (such as monthly SIPs) over 5–10 years often matters much more than attempting to time the market.\n' +
        '• **Risk Profile:** Assess your personal timeline and tolerance before committing funds.\n\n' +
        '*Note: Always consult a certified financial planner for regulated investment advice.*'
      );
    }

    if (lower.includes('debt') || lower.includes('loan') || lower.includes('credit')) {
      return (
        'To systematically manage and eliminate debt, consider these proven strategies:\n\n' +
        '1. **Avalanche Method:** Prioritize paying down the highest interest rate balance first (saves the most money over time).\n' +
        '2. **Snowball Method:** Pay off the smallest loan balance first (provides quick psychological wins and momentum).\n' +
        '3. **Avoid Carrying High APR:** High-interest credit card debt compounds rapidly; pay statement balances in full whenever possible.\n\n' +
        '*Note: For complex debt restructuring, seek guidance from qualified debt advisory services.*'
      );
    }

    // General fallback suggestion
    return (
      `Thank you for your question. Based on the scenario you described:\n\n` +
      `• **Clarify Baseline Costs:** Start by listing fixed non-negotiables (housing, utilities, food) versus flexible spending.\n` +
      `• **Set Measurable Milestones:** Break larger targets into smaller weekly or monthly milestones.\n` +
      `• **Periodic Reflection:** Schedule a 10-minute check-in every two weeks to adjust your plan as unexpected costs arise.\n\n` +
      `*Disclaimer: I provide general educational suggestions. For personalized tax, legal, or investment decisions, consult a qualified professional.*`
    );
  }
}
