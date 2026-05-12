import { BaseExtractor, type ExtractedMessage } from './BaseExtractor';

export class GeminiExtractor extends BaseExtractor {
  platformName = 'gemini';

  detect(): boolean {
    return window.location.hostname.includes('gemini.google.com');
  }

  extractMessages(): ExtractedMessage[] {
    const msgs: ExtractedMessage[] = [];
    
    const userEls = document.querySelectorAll<HTMLElement>('user-query, .user-query-container, .query-text');
    const modelEls = document.querySelectorAll<HTMLElement>('model-response, .model-response, .response-content');

    const maxLen = Math.max(userEls.length, modelEls.length);
    for (let i = 0; i < maxLen; i++) {
      if (userEls[i]) {
        const content = this.cleanText(userEls[i]);
        if (content.length > 2) msgs.push({ role: 'user', content, timestamp: new Date().toISOString() });
      }
      if (modelEls[i]) {
        const content = this.cleanText(modelEls[i]);
        if (content.length > 2) msgs.push({ role: 'assistant', content, timestamp: new Date().toISOString() });
      }
    }
    return msgs;
  }
}
