import { db } from '../lib/storage/db';
import { openPlatformAndInject } from '../navigation/openPlatform';

chrome.runtime.onInstalled.addListener(() => {
  console.log('[LinkChat] Extension installed');
});

chrome.runtime.onMessage.addListener((
  request: { type: string; data?: any },
  _sender,
  sendResponse: (r: any) => void
) => {
  if (request.type === 'SAVE_CHAT') {
    handleSaveChat(request.data).then(sendResponse);
    return true;
  }
  if (request.type === 'GET_CHATS') {
    db.chats.orderBy('updatedAt').reverse().toArray()
      .then(chats => sendResponse({ success: true, chats }))
      .catch((e: unknown) => sendResponse({ success: false, error: String(e) }));
    return true;
  }
  if (request.type === 'CROSS_LLM_NAVIGATE') {
    openPlatformAndInject(request.data.platform, request.data.prompt)
      .then(() => sendResponse({ success: true }))
      .catch((e: unknown) => sendResponse({ success: false, error: String(e) }));
    return true;
  }
});

async function handleSaveChat(data: any) {
  try {
    const id = data.url.replace(/[^a-zA-Z0-9]/g, '').slice(-24);
    await db.chats.put({ id, platform: data.platform, url: data.url, title: data.title || 'Untitled', messages: data.messages, updatedAt: Date.now() });
    console.log(`[LinkChat] Saved ${data.messages?.length ?? 0} messages from ${data.platform}`);
    return { success: true };
  } catch (e: unknown) {
    console.error('[LinkChat] Save failed:', e);
    return { success: false, error: String(e) };
  }
}
