// ChatGPT Content Script — LinkChat
import { type ExtractedChat, type ExtractedMessage, generateChatId, debounce } from './shared/extractor';

const PLATFORM = 'chatgpt';

function extractMessages(): ExtractedMessage[] {
  const messages: ExtractedMessage[] = [];

  // ChatGPT renders each turn as an article with data-testid
  // Fallback: [data-message-author-role] covers older and newer layouts
  const turns = document.querySelectorAll<HTMLElement>(
    'article[data-testid*="conversation-turn"], [data-message-author-role]'
  );

  turns.forEach((el, i) => {
    const role = (
      el.getAttribute('data-message-author-role') ||
      (el.getAttribute('data-testid') || '').includes('user') ? 'user' : 'assistant'
    ) as 'user' | 'assistant';

    // Prefer inner markdown/prose containers for clean text
    const contentEl =
      el.querySelector('.markdown') ||
      el.querySelector('.whitespace-pre-wrap') ||
      el.querySelector('[class*="prose"]') ||
      el;

    const content = (contentEl?.textContent || '').trim();
    if (!content) return;

    messages.push({
      id: `msg-${i}`,
      role,
      content,
      timestamp: Date.now(),
    });
  });

  console.log(`[LinkChat] ChatGPT: extracted ${messages.length} messages`);
  return messages;
}

function getTitle(): string {
  // Try the sidebar active item first, then page title
  const sidebarActive = document.querySelector<HTMLElement>(
    'nav [aria-current="page"], nav a.active, nav [class*="active"]'
  );
  return (sidebarActive?.textContent?.trim() || document.title.replace(' - ChatGPT', '') || 'ChatGPT Chat').trim();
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
      console.warn('[LinkChat] ChatGPT: send error', chrome.runtime.lastError.message);
    } else {
      console.log('[LinkChat] ChatGPT: saved chat', generateChatId(chat.url), res);
    }
  });
}

const debouncedExtract = debounce(sendExtraction, 2000);

// Watch for new messages
const observer = new MutationObserver(() => {
  debouncedExtract();
});

observer.observe(document.body, {
  childList: true,
  subtree: true,
  characterData: true,
});

// Also extract on URL change (SPA navigation)
let lastUrl = location.href;
new MutationObserver(() => {
  if (location.href !== lastUrl) {
    lastUrl = location.href;
    console.log('[LinkChat] ChatGPT: URL changed, re-extracting');
    setTimeout(sendExtraction, 1500);
  }
}).observe(document, { subtree: true, childList: true });

// Initial extract after page settles
setTimeout(sendExtraction, 2000);
console.log('[LinkChat] ChatGPT content script active on', window.location.href);
