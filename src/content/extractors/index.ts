export type Platform = 'chatgpt' | 'claude' | 'gemini' | 'perplexity' | 'unknown';

export interface ExtractedMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
}

export interface ExtractionResult {
  platform: Platform;
  title: string;
  url: string;
  messages: ExtractedMessage[];
  extractedAt: number;
}

// ── Platform Detection ────────────────────────────────────────────────────────
export function detectPlatform(): Platform {
  const host = window.location.hostname;
  if (host.includes('chatgpt.com')) return 'chatgpt';
  if (host.includes('claude.ai')) return 'claude';
  if (host.includes('gemini.google.com')) return 'gemini';
  if (host.includes('perplexity.ai')) return 'perplexity';
  return 'unknown';
}

// ── Helpers ───────────────────────────────────────────────────────────────────
function cleanText(el: Element): string {
  const clone = el.cloneNode(true) as Element;
  // Remove buttons, icons, and action overlays
  clone.querySelectorAll('button, svg, [aria-label], .copy-button, [data-radix-tooltip-trigger]')
    .forEach(n => n.remove());
  return (clone.textContent || '').trim().replace(/\s+/g, ' ');
}

// ── ChatGPT ───────────────────────────────────────────────────────────────────
function extractChatGPT(): ExtractedMessage[] {
  const msgs: ExtractedMessage[] = [];

  // Primary: article tags with turn IDs (newest ChatGPT UI)
  const articles = document.querySelectorAll<HTMLElement>('article[data-testid*="conversation-turn"]');
  if (articles.length > 0) {
    articles.forEach((article, i) => {
      const testId = article.getAttribute('data-testid') || '';
      const role: 'user' | 'assistant' = testId.includes('human') || testId.endsWith('-1') || i % 2 === 0
        ? 'user' : 'assistant';

      const prose = article.querySelector('.markdown, .whitespace-pre-wrap, [class*="prose"]');
      const content = cleanText(prose || article);
      if (content.length > 2) msgs.push({ role, content, timestamp: Date.now() });
    });
    if (msgs.length > 0) {
      console.log(`[LinkChat] ChatGPT: ${msgs.length} messages via article selector`);
      return msgs;
    }
  }

  // Fallback: data-message-author-role
  const turns = document.querySelectorAll<HTMLElement>('[data-message-author-role]');
  turns.forEach(el => {
    const role = el.getAttribute('data-message-author-role') as 'user' | 'assistant';
    if (role !== 'user' && role !== 'assistant') return;
    const prose = el.querySelector('.markdown, .whitespace-pre-wrap') || el;
    const content = cleanText(prose);
    if (content.length > 2) msgs.push({ role, content, timestamp: Date.now() });
  });

  console.log(`[LinkChat] ChatGPT: ${msgs.length} messages via fallback selector`);
  return msgs;
}

// ── Claude ────────────────────────────────────────────────────────────────────
function extractClaude(): ExtractedMessage[] {
  const msgs: ExtractedMessage[] = [];
  console.log('[LinkChat] Claude extractor active');

  // Strategy 1: data-testid human-turn / ai-turn
  const humanTurns = document.querySelectorAll<HTMLElement>('[data-testid="human-turn"]');
  const aiTurns = document.querySelectorAll<HTMLElement>('[data-testid="ai-turn"]');

  if (humanTurns.length > 0 || aiTurns.length > 0) {
    const maxLen = Math.max(humanTurns.length, aiTurns.length);
    for (let i = 0; i < maxLen; i++) {
      if (humanTurns[i]) {
        const content = cleanText(humanTurns[i]);
        if (content.length > 2) msgs.push({ role: 'user', content, timestamp: Date.now() });
      }
      if (aiTurns[i]) {
        const content = cleanText(aiTurns[i]);
        if (content.length > 2) msgs.push({ role: 'assistant', content, timestamp: Date.now() });
      }
    }
    if (msgs.length > 0) {
      console.log(`[LinkChat] Claude: ${msgs.length} messages via testid`);
      return msgs;
    }
  }

  // Strategy 2: Look for Claude's message structure by class patterns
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
        const content = cleanText(el);
        if (content.length > 2) msgs.push({ role: isUser ? 'user' : 'assistant', content, timestamp: Date.now() });
      });
      if (msgs.length > 0) {
        console.log(`[LinkChat] Claude: ${msgs.length} messages via ${sel}`);
        return msgs;
      }
    }
  }

  // Strategy 3: Generic prose blocks inside main conversation container
  const main = document.querySelector('main, [class*="conversation"], [class*="chat"]');
  if (main) {
    const proseBlocks = main.querySelectorAll<HTMLElement>('.prose, [class*="prose"], p');
    proseBlocks.forEach((el, i) => {
      const content = cleanText(el);
      if (content.length > 10) {
        msgs.push({ role: i % 2 === 0 ? 'user' : 'assistant', content, timestamp: Date.now() });
      }
    });
  }

  console.log(`[LinkChat] Claude: ${msgs.length} messages via generic fallback`);
  return msgs;
}

// ── Gemini ────────────────────────────────────────────────────────────────────
function extractGemini(): ExtractedMessage[] {
  const msgs: ExtractedMessage[] = [];
  console.log('[LinkChat] Gemini extractor active');

  // Gemini uses custom elements: <user-query> and <model-response>
  const userEls = document.querySelectorAll<HTMLElement>('user-query, .user-query-container, .query-text');
  const modelEls = document.querySelectorAll<HTMLElement>('model-response, .model-response, .response-content');

  const maxLen = Math.max(userEls.length, modelEls.length);
  for (let i = 0; i < maxLen; i++) {
    if (userEls[i]) {
      const content = cleanText(userEls[i]);
      if (content.length > 2) msgs.push({ role: 'user', content, timestamp: Date.now() });
    }
    if (modelEls[i]) {
      const content = cleanText(modelEls[i]);
      if (content.length > 2) msgs.push({ role: 'assistant', content, timestamp: Date.now() });
    }
  }

  console.log(`[LinkChat] Gemini: ${msgs.length} messages`);
  return msgs;
}

// ── Perplexity ────────────────────────────────────────────────────────────────
function extractPerplexity(): ExtractedMessage[] {
  const msgs: ExtractedMessage[] = [];
  console.log('[LinkChat] Perplexity extractor active');

  // Perplexity: user queries and AI answers
  const queries = document.querySelectorAll<HTMLElement>(
    '[data-testid*="query"], .my-md-query, .query-message, [class*="userMessage"], [class*="UserMessage"]'
  );
  const answers = document.querySelectorAll<HTMLElement>(
    '[data-testid*="answer"], .answer-section, .prose, [class*="answerGroup"], [class*="AnswerGroup"]'
  );

  const maxLen = Math.max(queries.length, answers.length);
  for (let i = 0; i < maxLen; i++) {
    if (queries[i]) {
      const content = cleanText(queries[i]);
      if (content.length > 2) msgs.push({ role: 'user', content, timestamp: Date.now() });
    }
    if (answers[i]) {
      const content = cleanText(answers[i]);
      if (content.length > 10) msgs.push({ role: 'assistant', content, timestamp: Date.now() });
    }
  }

  // Fallback: all prose blocks
  if (msgs.length === 0) {
    document.querySelectorAll<HTMLElement>('.prose').forEach((el, i) => {
      const content = cleanText(el);
      if (content.length > 10) msgs.push({ role: i % 2 === 0 ? 'user' : 'assistant', content, timestamp: Date.now() });
    });
  }

  console.log(`[LinkChat] Perplexity: ${msgs.length} messages`);
  return msgs;
}

// ── Main Extract ──────────────────────────────────────────────────────────────
export function extractCurrentPage(): ExtractionResult {
  const platform = detectPlatform();
  let messages: ExtractedMessage[] = [];

  if (platform === 'chatgpt') messages = extractChatGPT();
  else if (platform === 'claude') messages = extractClaude();
  else if (platform === 'gemini') messages = extractGemini();
  else if (platform === 'perplexity') messages = extractPerplexity();

  const title = document.title.split(' - ')[0].trim() || 'Untitled';
  return { platform, title, url: window.location.href, messages, extractedAt: Date.now() };
}
