export interface ILLMAdapter {
  platformName: string;
  extractContext(): any;
  injectPrompt(prompt: string): void;
}
