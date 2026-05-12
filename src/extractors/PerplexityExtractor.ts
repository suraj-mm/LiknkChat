import { BaseExtractor, type ExtractedMessage } from './BaseExtractor';

export class PerplexityExtractor extends BaseExtractor {
  platformName = 'perplexity';

  detect(): boolean {
    return window.location.hostname.includes('perplexity.ai');
  }

  extractMessages(): ExtractedMessage[] {
    const msgs: ExtractedMessage[] = [];
    
    // Perplexity query and answer blocks
    const queries = document.querySelectorAll<HTMLElement>(
      '[data-testid*="query"], .my-md-query, .query-message, [class*="userMessage"], [class*="UserMessage"], [class*="query"]'
    );
    const answers = document.querySelectorAll<HTMLElement>(
      '[data-testid*="answer"], .answer-section, .prose, [class*="answerGroup"], [class*="AnswerGroup"], [class*="answer"]'
    );

    const maxLen = Math.max(queries.length, answers.length);
    if (maxLen > 0) {
      for (let i = 0; i < maxLen; i++) {
        if (queries[i]) {
          const content = this.cleanText(queries[i]);
          if (content.length > 2) msgs.push({ role: 'user', content, timestamp: new Date().toISOString() });
        }
        if (answers[i]) {
          const content = this.cleanText(answers[i]);
          if (content.length > 10) msgs.push({ role: 'assistant', content, timestamp: new Date().toISOString() });
        }
      }
      return msgs;
    }

    // Fallback: simple prose
    document.querySelectorAll<HTMLElement>('.prose').forEach((el, i) => {
      const content = this.cleanText(el);
      if (content.length > 10) msgs.push({ role: i % 2 === 0 ? 'user' : 'assistant', content, timestamp: new Date().toISOString() });
    });

    return msgs;
  }
}
