import { AIProvider, AIChatTurn } from './aiProvider';

export class MockFinancialProvider implements AIProvider {
  name = 'ExpenseMate Educational Assistant (Local Demo)';

  async generateReply(
    message: string,
    _history: AIChatTurn[] = [],
    systemInstruction?: string
  ): Promise<string> {
    const lower = message.toLowerCase();

    // Check if the user is asking an affordability or purchase question
    if (
      lower.includes('afford') ||
      lower.includes('laptop') ||
      lower.includes('buy') ||
      lower.includes('purchase')
    ) {
      // Check if price is mentioned (e.g. ₹45,000, 45000, 50,000)
      const priceMatch = message.match(/(?:₹|\$|£|€|rs\.?|inr)?\s*(\d{1,3}(?:,\d{3})*|\d+)(?:\s*(?:k|thousand))?/i);
      
      // Parse snapshot details if present in systemInstruction
      let monthlyIncomeStr = '';
      let monthlyExpensesStr = '';
      let monthlySurplusStr = '';

      if (systemInstruction) {
        const incMatch = systemInstruction.match(/Monthly Confirmed Income:\s*([^\n(]+)/i);
        const expMatch = systemInstruction.match(/Monthly Confirmed Expenses:\s*([^\n(]+)/i);
        const surpMatch = systemInstruction.match(/Net Monthly Cash Flow \/ Surplus:\s*([^\n[]+)/i);
        if (incMatch) monthlyIncomeStr = incMatch[1].trim();
        if (expMatch) monthlyExpensesStr = expMatch[1].trim();
        if (surpMatch) monthlySurplusStr = surpMatch[1].trim();
      }

      const hasSnapshot = Boolean(monthlyIncomeStr || monthlySurplusStr);

      if (lower.includes('laptop') || lower.includes('afford')) {
        return (
          `### Financial Affordability Analysis\n\n` +
          `**1. Financial Overview:**\n` +
          (hasSnapshot
            ? `• **Monthly Confirmed Income:** ${monthlyIncomeStr}\n` +
              `• **Monthly Confirmed Expenses:** ${monthlyExpensesStr}\n` +
              `• **Net Monthly Surplus:** ${monthlySurplusStr}\n\n`
            : `• **Net Monthly Surplus:** Based on your current tracked income and expenses.\n\n`) +
          `**2. Affordability Recommendation:**\n` +
          `• **Evaluation:** If purchasing a mid-range laptop (e.g. ₹40,000–₹50,000), compare this directly against your monthly surplus and emergency buffer.\n` +
          `• **Rule of Thumb:** Discretionary tech purchases should not exceed your single-month free surplus unless you have a dedicated tech savings buffer.\n` +
          `• **Action Plan:** If the cost exceeds your monthly surplus, allocate 50% of your net monthly surplus into a dedicated savings goal for 2–3 months before purchasing.\n\n` +
          `*Note: This is simulated guidance based on your ExpenseMate financial snapshot.*`
        );
      }
    }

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
