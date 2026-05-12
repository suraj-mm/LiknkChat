export function injectIntoClaude(prompt: string): boolean {
  const inputEl = document.querySelector<HTMLElement>('.ProseMirror[contenteditable="true"]');
  if (!inputEl) return false;

  inputEl.focus();

  // ProseMirror handles paste events natively and maps them to its state
  const dataTransfer = new DataTransfer();
  dataTransfer.setData('text/plain', prompt);
  const pasteEvent = new ClipboardEvent('paste', {
    clipboardData: dataTransfer,
    bubbles: true,
    cancelable: true
  });
  inputEl.dispatchEvent(pasteEvent);

  // Fallback to execCommand if paste event isn't intercepted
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

  inputEl.focus();
  return true;
}
