export function injectIntoGemini(prompt: string): boolean {
  const inputEl = document.querySelector<HTMLElement>('rich-textarea [contenteditable="true"], textarea.text-input-field, .ql-editor');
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
    // Rich text editor
    const dataTransfer = new DataTransfer();
    dataTransfer.setData('text/plain', prompt);
    inputEl.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dataTransfer, bubbles: true, cancelable: true }));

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
