// Gemini Content Script — LinkChat
import { type ExtractedChat, type ExtractedMessage, generateChatId, debounce } from './shared/extractor';

const PLATFORM = 'gemini';

function extractMessages(): ExtractedMessage[] {
  const messages: ExtractedMessage[] = [];

  // Gemini uses custom web components
  // User queries: <user-query> or .user-query-text
  // Model responses: <model-response> or .response-container

  const userEls = document.querySelectorAll<HTMLElement>(
    'user-query, .user-query-container, [class*="user-query"], .query-text'
  );
  const modelEls = document.querySelectorAll<HTMLElement>(
    'model-response, .model-response, .response-container, [class*="model-response"]'
  );

  const maxLen = Math.max(userEls.length, modelEls.length);
  for (let i = 0; i < maxLen; i++) {
    if (userEls[i]) {
      const content = (userEls[i].textContent || '').trim();
      if (content) messages.push({ id: `u-${i}`, role: 'user', content, timestamp: Date.now() });
    }
    if (modelEls[i]) {
      // Strip copy/action buttons text from model responses
      const clone = modelEls[i].cloneNode(true) as HTMLElement;
      clone.querySelectorAll('button, .copy-button, [aria-label]').forEach(b => b.remove());
      const content = (clone.textContent || '').trim();
      if (content) messages.push({ id: `a-${i}`, role: 'assistant', content, timestamp: Date.now() });
    }
  }

  // Fallback: message-content containers
  if (messages.length === 0) {
    const containers = document.querySelectorAll<HTMLElement>('message-content, .message-content');
    containers.forEach((el, i) => {
      const content = (el.textContent || '').trim();
      if (content) {
        messages.push({ id: `fb-${i}`, role: i % 2 === 0 ? 'user' : 'assistant', content, timestamp: Date.now() });
      }
    });
  }

  console.log(`[LinkChat] Gemini: extracted ${messages.length} messages`);
  return messages;
}

function getTitle(): string {
  const titleEl = document.querySelector<HTMLElement>(
    'h1, .conversation-title, [class*="title"]'
  );
  return (titleEl?.textContent?.trim() || document.title.replace(' - Gemini', '') || 'Gemini Chat').trim();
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
      console.warn('[LinkChat] Gemini: send error', chrome.runtime.lastError.message);
    } else {
      console.log('[LinkChat] Gemini: saved chat', generateChatId(chat.url), res);
    }
  });
}

const debouncedExtract = debounce(sendExtraction, 2000);
const observer = new MutationObserver(() => debouncedExtract());
observer.observe(document.body, { childList: true, subtree: true, characterData: true });

let lastUrl = location.href;
new MutationObserver(() => {
  if (location.href !== lastUrl) {
    lastUrl = location.href;
    console.log('[LinkChat] Gemini: URL changed, re-extracting');
    setTimeout(sendExtraction, 1500);
  }
}).observe(document, { subtree: true, childList: true });

setTimeout(sendExtraction, 2000);
console.log('[LinkChat] Gemini content script active on', window.location.href);
