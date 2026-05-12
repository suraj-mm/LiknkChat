// Claude Content Script — LinkChat
import { type ExtractedChat, type ExtractedMessage, generateChatId, debounce } from './shared/extractor';

const PLATFORM = 'claude';

function extractMessages(): ExtractedMessage[] {
  const messages: ExtractedMessage[] = [];

  // Claude uses data-testid attributes on turn containers
  const userTurns = Array.from(document.querySelectorAll<HTMLElement>(
    '[data-testid="human-turn"], .human-turn, [class*="HumanTurn"]'
  ));
  const aiTurns = Array.from(document.querySelectorAll<HTMLElement>(
    '[data-testid="ai-turn"], .ai-turn, [class*="AssistantTurn"]'
  ));

  // Interleave: Claude alternates user/assistant
  const maxLen = Math.max(userTurns.length, aiTurns.length);
  for (let i = 0; i < maxLen; i++) {
    if (userTurns[i]) {
      const content = (userTurns[i].textContent || '').trim();
      if (content) messages.push({ id: `u-${i}`, role: 'user', content, timestamp: Date.now() });
    }
    if (aiTurns[i]) {
      const content = (aiTurns[i].textContent || '').trim();
      if (content) messages.push({ id: `a-${i}`, role: 'assistant', content, timestamp: Date.now() });
    }
  }

  // Fallback: generic prose containers if specific selectors miss
  if (messages.length === 0) {
    const allProse = document.querySelectorAll<HTMLElement>('.prose, [class*="message-content"]');
    allProse.forEach((el, i) => {
      const content = (el.textContent || '').trim();
      if (content) {
        messages.push({ id: `fb-${i}`, role: i % 2 === 0 ? 'user' : 'assistant', content, timestamp: Date.now() });
      }
    });
  }

  console.log(`[LinkChat] Claude: extracted ${messages.length} messages`);
  return messages;
}

function getTitle(): string {
  const titleEl = document.querySelector<HTMLElement>(
    '[data-testid="chat-title"], h1, .conversation-title, [class*="ConversationTitle"]'
  );
  return (titleEl?.textContent?.trim() || document.title.replace(' - Claude', '') || 'Claude Chat').trim();
}

function sendExtraction() {
  const messages = extractMessages();
  if (messages.length === 0) return;

  const chat: ExtractedChat = {
    platform: PLATFORM,
    url: window.location.href,
    title: getTitle(),
    messages,
  };

  chrome.runtime.sendMessage({ type: 'SAVE_CHAT', data: chat }, (res) => {
    if (chrome.runtime.lastError) {
      console.warn('[LinkChat] Claude: send error', chrome.runtime.lastError.message);
    } else {
      console.log('[LinkChat] Claude: saved chat', generateChatId(chat.url), res);
    }
  });
}

const debouncedExtract = debounce(sendExtraction, 2000);

const observer = new MutationObserver(() => {
  debouncedExtract();
});

observer.observe(document.body, { childList: true, subtree: true, characterData: true });

// SPA navigation detection
let lastUrl = location.href;
new MutationObserver(() => {
  if (location.href !== lastUrl) {
    lastUrl = location.href;
    console.log('[LinkChat] Claude: URL changed, re-extracting');
    setTimeout(sendExtraction, 1500);
  }
}).observe(document, { subtree: true, childList: true });

setTimeout(sendExtraction, 2000);
console.log('[LinkChat] Claude content script active on', window.location.href);
