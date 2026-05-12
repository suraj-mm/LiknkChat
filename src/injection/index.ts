import { injectIntoChatGPT } from './injectIntoChatGPT';
import { injectIntoClaude } from './injectIntoClaude';
import { injectIntoGemini } from './injectIntoGemini';
import { injectIntoPerplexity } from './injectIntoPerplexity';

export function startPromptInjection(prompt: string, platform: string) {
  const maxAttempts = 60; // Up to 30 seconds wait
  let attempts = 0;

  const tryInject = () => {
    attempts++;
    let success = false;

    try {
      if (platform === 'chatgpt') success = injectIntoChatGPT(prompt);
      else if (platform === 'claude') success = injectIntoClaude(prompt);
      else if (platform === 'gemini') success = injectIntoGemini(prompt);
      else if (platform === 'perplexity') success = injectIntoPerplexity(prompt);
      
      // Fallback
      if (!success && platform === 'unknown') {
         success = injectIntoPerplexity(prompt) || injectIntoChatGPT(prompt);
      }
    } catch (e) {
      console.error(`[LinkChat] Injection error on ${platform}:`, e);
    }

    if (success) {
      console.log(`[LinkChat] Successfully injected prompt into ${platform}`);
      showToast(`Prompt injected into ${platform.charAt(0).toUpperCase() + platform.slice(1)} successfully`);
    } else {
      if (attempts < maxAttempts) {
        setTimeout(tryInject, 500);
      } else {
        console.error(`[LinkChat] Failed to inject prompt into ${platform} after ${maxAttempts} attempts.`);
      }
    }
  };

  tryInject();
}

function showToast(msg: string) {
  const t = document.createElement('div');
  t.textContent = msg;
  t.style.cssText = 'position:fixed;top:20px;left:50%;transform:translateX(-50%);background:#10b981;color:white;padding:8px 16px;border-radius:20px;font-size:13px;font-family:sans-serif;z-index:2147483647;box-shadow:0 10px 25px rgba(0,0,0,0.2);transition:opacity 0.3s;';
  document.body.appendChild(t);
  setTimeout(() => {
    t.style.opacity = '0';
    setTimeout(() => t.remove(), 300);
  }, 4000);
}
