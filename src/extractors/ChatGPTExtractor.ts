import { BaseExtractor, type ExtractedMessage } from './BaseExtractor';

export class ChatGPTExtractor extends BaseExtractor {
  platformName = 'chatgpt';

  detect(): boolean {
    return window.location.hostname.includes('chatgpt.com') || window.location.hostname.includes('chat.openai.com');
  }

  extractMessages(): ExtractedMessage[] {
    const msgs: ExtractedMessage[] = [];
    const articles = document.querySelectorAll<HTMLElement>('article[data-testid*="conversation-turn"]');
    
    if (articles.length > 0) {
      articles.forEach((article, i) => {
        const testId = article.getAttribute('data-testid') || '';
        const role = testId.includes('human') || testId.endsWith('-1') || i % 2 === 0 ? 'user' : 'assistant';
        const prose = article.querySelector('.markdown, .whitespace-pre-wrap, [class*="prose"]');
        const content = this.cleanText(prose || article);
        if (content.length > 2) msgs.push({ role, content, timestamp: new Date().toISOString() });
      });
      return msgs;
    }

    const turns = document.querySelectorAll<HTMLElement>('[data-message-author-role]');
    turns.forEach(el => {
      const role = el.getAttribute('data-message-author-role') as 'user' | 'assistant';
      if (role !== 'user' && role !== 'assistant') return;
      const prose = el.querySelector('.markdown, .whitespace-pre-wrap') || el;
      const content = this.cleanText(prose);
      if (content.length > 2) msgs.push({ role, content, timestamp: new Date().toISOString() });
    });

    return msgs;
  }
}
