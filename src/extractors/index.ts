import { BaseExtractor } from './BaseExtractor';
import { ChatGPTExtractor } from './ChatGPTExtractor';
import { ClaudeExtractor } from './ClaudeExtractor';
import { GeminiExtractor } from './GeminiExtractor';
import { PerplexityExtractor } from './PerplexityExtractor';

export * from './BaseExtractor';
export * from './ChatGPTExtractor';
export * from './ClaudeExtractor';
export * from './GeminiExtractor';
export * from './PerplexityExtractor';

export function getExtractor(): BaseExtractor | null {
  const extractors = [
    new ChatGPTExtractor(),
    new ClaudeExtractor(),
    new GeminiExtractor(),
    new PerplexityExtractor()
  ];

  for (const ext of extractors) {
    if (ext.detect()) {
      return ext;
    }
  }
  
  return null;
}
