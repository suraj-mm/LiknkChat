export async function openPlatformAndInject(platform: string, prompt: string) {
  const targetUrls: Record<string, string> = {
    chatgpt: 'https://chatgpt.com/',
    claude: 'https://claude.ai/new',
    gemini: 'https://gemini.google.com/app',
    perplexity: 'https://www.perplexity.ai/'
  };
  
  const url = targetUrls[platform];
  if (!url) return;

  // 1. Store the prompt for injection upon load
  await chrome.storage.local.set({ pendingInjection: prompt });

  // 2. Try to find an existing tab for this platform
  const tabs = await chrome.tabs.query({ url: url + '*' });
  
  if (tabs.length > 0 && tabs[0].id) {
    // Bring existing tab to front
    await chrome.tabs.update(tabs[0].id, { active: true });
    // Important: we must reload the page so the content script runs on fresh DOM
    // and reads `pendingInjection` from storage
    await chrome.tabs.reload(tabs[0].id);
  } else {
    // Open a new tab
    await chrome.tabs.create({ url });
  }
}
