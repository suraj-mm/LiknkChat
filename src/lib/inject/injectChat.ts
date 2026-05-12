export async function injectTextIntoActiveTab(text: string) {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab.id) return;

  await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    func: (injectText: string) => {
      // Very basic injection - find the first likely textarea or contenteditable
      const input = document.querySelector('textarea, [contenteditable="true"]') as HTMLElement;
      if (input) {
        if (input instanceof HTMLTextAreaElement) {
          input.value = injectText;
          input.dispatchEvent(new Event('input', { bubbles: true }));
        } else {
          input.innerText = injectText;
          input.dispatchEvent(new Event('input', { bubbles: true }));
        }
      }
    },
    args: [text]
  });
}
