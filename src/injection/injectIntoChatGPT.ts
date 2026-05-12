export function injectIntoChatGPT(prompt: string): boolean {
  const inputEl = document.querySelector<HTMLElement>('#prompt-textarea, [data-id="root"] [contenteditable="true"]');
  if (!inputEl) return false;

  inputEl.focus();

  if (inputEl instanceof HTMLTextAreaElement) {
    const nativeInputValueSetter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, "value")?.set;
    if (nativeInputValueSetter) {
      nativeInputValueSetter.call(inputEl, prompt);
    } else {
      inputEl.value = prompt;
    }
    inputEl.dispatchEvent(new Event('input', { bubbles: true }));
    inputEl.dispatchEvent(new Event('change', { bubbles: true }));
  } else {
    // New ProseMirror / contenteditable ChatGPT input
    // 1. Try Paste Event
    const dataTransfer = new DataTransfer();
    dataTransfer.setData('text/plain', prompt);
    const pasteEvent = new ClipboardEvent('paste', { clipboardData: dataTransfer, bubbles: true, cancelable: true });
    inputEl.dispatchEvent(pasteEvent);
    
    // 2. Fallback to execCommand if paste failed
    setTimeout(() => {
      if (!inputEl.textContent?.includes(prompt.slice(0, 10))) {
         if (document.queryCommandSupported('insertText')) {
           document.execCommand('insertText', false, prompt);
         } else {
           inputEl.textContent = prompt;
         }
         inputEl.dispatchEvent(new Event('input', { bubbles: true }));
      }
    }, 50);
  }

  inputEl.focus();
  return true;
}
