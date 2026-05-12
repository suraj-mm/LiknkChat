export function injectIntoPerplexity(prompt: string): boolean {
  // Try to find the new thread textarea or active textarea
  const inputEl = document.querySelector<HTMLElement>('textarea[placeholder*="Ask"], textarea:not([hidden])');
  if (!inputEl) return false;

  if (inputEl instanceof HTMLTextAreaElement || inputEl instanceof HTMLInputElement) {
    inputEl.focus();
    
    // React value override
    const nativeInputValueSetter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, "value")?.set;
    if (nativeInputValueSetter) {
      nativeInputValueSetter.call(inputEl, prompt);
    } else {
      inputEl.value = prompt;
    }
    
    inputEl.dispatchEvent(new Event('input', { bubbles: true }));
    inputEl.dispatchEvent(new Event('change', { bubbles: true }));
    inputEl.focus();
    return true;
  }
  
  return false;
}
