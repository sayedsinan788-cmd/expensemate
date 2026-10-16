export interface AIProvider {
  name: string;
  generateReply(message: string): Promise<string>;
}
