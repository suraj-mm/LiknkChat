import { BaseExtractor, type ExtractedMessage } from './BaseExtractor';

export class ClaudeExtractor extends BaseExtractor {
  platformName = 'claude';

  detect(): boolean {
    return window.location.hostname.includes('claude.ai');
  }

  extractMessages(): ExtractedMessage[] {
    const msgs: ExtractedMessage[] = [];
    
    // Primary selectors for Claude
    const humanTurns = document.querySelectorAll<HTMLElement>('[data-testid="human-turn"], .font-user-message');
    const aiTurns = document.querySelectorAll<HTMLElement>('[data-testid="ai-turn"], .font-claude-message');

    if (humanTurns.length > 0 || aiTurns.length > 0) {
      const maxLen = Math.max(humanTurns.length, aiTurns.length);
      for (let i = 0; i < maxLen; i++) {
        if (humanTurns[i]) {
          const content = this.cleanText(humanTurns[i]);
          if (content.length > 2) msgs.push({ role: 'user', content, timestamp: new Date().toISOString() });
        }
        if (aiTurns[i]) {
          const content = this.cleanText(aiTurns[i]);
          if (content.length > 2) msgs.push({ role: 'assistant', content, timestamp: new Date().toISOString() });
        }
      }
      return msgs;
    }

    // Fallbacks
    const possibleSelectors = [
      '.human-turn', '.ai-turn',
      '[class*="HumanTurn"]', '[class*="AssistantTurn"]',
      '[class*="human_turn"]', '[class*="ai_turn"]',
      '[class*="UserMessage"]', '[class*="AssistantMessage"]',
    ];

    for (const sel of possibleSelectors) {
      const els = document.querySelectorAll<HTMLElement>(sel);
      if (els.length > 0) {
        els.forEach(el => {
          const isUser = sel.toLowerCase().includes('human') || sel.toLowerCase().includes('user');
          const content = this.cleanText(el);
          if (content.length > 2) msgs.push({ role: isUser ? 'user' : 'assistant', content, timestamp: new Date().toISOString() });
        });
        return msgs;
      }
    }

    // Final fallback: all prose blocks in main container
    const main = document.querySelector('main, [class*="conversation"], [class*="chat"]');
    if (main) {
      const proseBlocks = main.querySelectorAll<HTMLElement>('.prose, [class*="prose"], p');
      proseBlocks.forEach((el, i) => {
        const content = this.cleanText(el);
        if (content.length > 10) {
          msgs.push({ role: i % 2 === 0 ? 'user' : 'assistant', content, timestamp: new Date().toISOString() });
        }
      });
    }

    return msgs;
  }
}
