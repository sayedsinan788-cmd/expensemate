export interface AIChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

export interface AIProvider {
  name: string;
  /**
   * Generate a reply from the user's current message plus the minimum
   * conversation context needed to answer follow-up questions.
   *
   * Providers must never receive database records, account data, or any
   * financial information that the user did not type into the chat.
   */
  generateReply(message: string, history?: AIChatTurn[]): Promise<string>;
}

/** A safe, client-facing AI failure with an explicit HTTP status and code. */
export class AIProviderError extends Error {
  code: string;
  statusCode: number;
  retryAfterSeconds?: number;

  constructor(
    code: string,
    message: string,
    statusCode = 502,
    retryAfterSeconds?: number
  ) {
    super(message);
    this.name = 'AIProviderError';
    this.code = code;
    this.statusCode = statusCode;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}
