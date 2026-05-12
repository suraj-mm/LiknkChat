/**
 * LinkChat Floating Overlay — Vanilla TypeScript
 */
import stylesRaw from './overlay.css?inline';
import { getExtractor, type ExtractedConversation } from '../extractors/index';
import { startPromptInjection } from '../injection/index';

// ─── Guard against double injection ──────────────────────────────────────────
if (document.getElementById('lc-host')) {
  console.log('[LinkChat] Already injected, skipping');
} else {
  bootstrap();
}

// ─── State ────────────────────────────────────────────────────────────────────
type Phase = 'idle' | 'extracting' | 'done' | 'error';
let phase: Phase = 'idle';
let result: ExtractedConversation | null = null;
let continuityPrompt = '';
let collapsed = false;
let activeTab: 'summary' | 'prompt' = 'summary';
let dragData: { startX: number; startY: number; origLeft: number; origTop: number } | null = null;

// DOM refs
let shadow: ShadowRoot;
let hostEl: HTMLDivElement;
let mountEl: HTMLDivElement;

// ─── Bootstrap ────────────────────────────────────────────────────────────────
function bootstrap() {
  // Check for cross-LLM pending injection first
  chrome.storage.local.get('pendingInjection', (data) => {
    if (data.pendingInjection) {
      chrome.storage.local.remove('pendingInjection');
      console.log('[LinkChat] Found pending injection. Starting injector.');
      const platform = getExtractor()?.platformName || 'unknown';
      startPromptInjection(data.pendingInjection as string, platform);
    }
  });

  hostEl = document.createElement('div');
  hostEl.id = 'lc-host';
  hostEl.style.cssText = 'position:fixed;bottom:20px;right:20px;z-index:2147483647;width:auto;height:auto;';
  document.body.appendChild(hostEl);

  shadow = hostEl.attachShadow({ mode: 'open' });

  const styleEl = document.createElement('style');
  styleEl.textContent = stylesRaw;
  shadow.appendChild(styleEl);

  mountEl = document.createElement('div');
  shadow.appendChild(mountEl);

  render();
  autoExtract();
  console.log('[LinkChat] Overlay bootstrapped on', window.location.hostname);
}

// ─── Auto-extract on load ─────────────────────────────────────────────────────
function autoExtract() {
  doExtract();
  // Re-try after a longer delay for slow/lazy-loaded pages like Claude
  setTimeout(() => {
    if (phase !== 'done' || (result && result.messages.length < 2)) {
      console.log('[LinkChat] Auto-re-extracting (delayed)...');
      doExtract();
    }
  }, 3000);
}

function doExtract() {
  phase = 'extracting';
  render();
  
  setTimeout(() => {
    const extractor = getExtractor();
    if (!extractor) {
      console.error('[LinkChat] Platform detection failed.');
      phase = 'error';
      render();
      return;
    }

    try {
      const res = extractor.extract();
      if (res.messages.length === 0) {
        phase = 'error';
      } else {
        result = res;
        continuityPrompt = buildPrompt(res);
        phase = 'done';

        // Persist via background
        chrome.runtime.sendMessage({
          type: 'SAVE_CHAT',
          data: { platform: res.platform, url: res.url, title: res.title, messages: res.messages }
        });
      }
    } catch (e) {
      console.error('[LinkChat] Extraction exception:', e);
      phase = 'error';
    }
    render();
  }, 1000);
}

// ─── Render (full re-render into shadow mount) ────────────────────────────────
function render() {
  if (collapsed) {
    mountEl.innerHTML = `
      <button class="lc-fab" id="lc-fab-btn" title="Open LinkChat">🔗</button>
    `;
    mountEl.querySelector('#lc-fab-btn')!.addEventListener('click', () => {
      collapsed = false;
      render();
    });
    return;
  }

  const extractor = getExtractor();
  const platform = result?.platform ?? (extractor ? extractor.platformName : 'unknown');
  const badgeCls = `badge-${platform}`;
  const badgeLabel = platform.charAt(0).toUpperCase() + platform.slice(1);

  const msgCount = result?.messages.length ?? 0;
  const statusHtml = (() => {
    if (phase === 'extracting') return `<div class="lc-dot lc-dot-yellow"></div><span>Extracting conversation…</span>`;
    if (phase === 'done') return `<div class="lc-dot lc-dot-green"></div><span>Extracted ${msgCount} messages ✓</span>`;
    if (phase === 'error') return `<div class="lc-dot lc-dot-red"></div><span>No messages found yet</span>`;
    return `<div class="lc-dot" style="background:#475569"></div><span>Ready</span>`;
  })();

  const bodyHtml = (() => {
    if (phase === 'extracting') {
      return `<div class="lc-empty"><div class="lc-empty-icon">⟳</div><div>Scanning conversation…</div></div>`;
    }
    if (phase === 'error') {
      return `
        <div class="lc-empty">
          <div class="lc-empty-icon">🔍</div>
          <div>No conversation detected.</div>
          <div style="margin-top:6px;color:#334155;font-size:11px;">
            Make sure you have a chat open, then press Re-Extract.
          </div>
        </div>`;
    }
    if (phase === 'done' && result) {
      const goals = extractGoals(result);
      const recentMsgs = result.messages.slice(-3).map(m => `
        <div style="margin-bottom:8px;">
          <div style="font-size:10px;font-weight:600;margin-bottom:3px;color:${m.role === 'user' ? '#60a5fa' : '#a78bfa'}">
            ${m.role === 'user' ? '👤 You' : `🤖 ${badgeLabel}`}
          </div>
          <div style="font-size:11px;color:#94a3b8;line-height:1.5;">
            ${esc(m.content.slice(0, 150))}${m.content.length > 150 ? '…' : ''}
          </div>
        </div>
      `).join('');

      const tabBar = `
        <div style="display:flex;gap:6px;margin-bottom:12px;">
          <button class="lc-btn lc-btn-secondary lc-tab-btn" data-tab="summary"
            style="${activeTab === 'summary' ? 'background:#1e3a5f;color:#60a5fa;' : ''}">📋 Summary</button>
          <button class="lc-btn lc-btn-secondary lc-tab-btn" data-tab="prompt"
            style="${activeTab === 'prompt' ? 'background:#2d1b69;color:#c4b5fd;' : ''}">✦ Prompt</button>
        </div>`;

      const summaryTab = activeTab === 'summary' ? `
        ${goals.length > 0 ? `
          <div class="lc-section">
            <div class="lc-section-title"><span>🎯</span> Detected Goals</div>
            <div class="lc-tags">${goals.slice(0, 3).map(g =>
              `<span class="lc-tag lc-tag-goal" title="${esc(g)}">${esc(g.slice(0, 55))}${g.length > 55 ? '…' : ''}</span>`
            ).join('')}</div>
          </div>` : ''}
        <div class="lc-section">
          <div class="lc-section-title"><span>💬</span> Recent Exchange</div>
          ${recentMsgs}
        </div>` : '';

      const promptTab = activeTab === 'prompt' ? `
        <div class="lc-section">
          <div class="lc-section-title"><span>✦</span> Continuity Prompt</div>
          <div class="lc-prompt-box">${esc(continuityPrompt)}</div>
        </div>` : '';

      return tabBar + summaryTab + promptTab;
    }
    return '';
  })();

  const actionsHtml = (() => {
    const reExtract = `<button class="lc-btn lc-btn-primary" id="lc-btn-extract" ${phase === 'extracting' ? 'disabled' : ''}>
      ${phase === 'extracting' ? '⟳ Extracting…' : '⬇ Re-Extract Conversation'}
    </button>`;
    const copy = phase === 'done'
      ? `<button class="lc-btn lc-btn-secondary" id="lc-btn-copy" style="margin-top:6px;">📋 Copy Continuity Prompt</button>`
      : '';
      
    const navigationHtml = phase === 'done' ? `
      <div class="lc-nav-section">
        <div class="lc-nav-title">Continue Workflow In:</div>
        <div class="lc-nav-grid">
          <button class="lc-nav-btn lc-nav-chatgpt" data-nav="chatgpt">ChatGPT</button>
          <button class="lc-nav-btn lc-nav-claude" data-nav="claude">Claude</button>
          <button class="lc-nav-btn lc-nav-gemini" data-nav="gemini">Gemini</button>
          <button class="lc-nav-btn lc-nav-perplexity" data-nav="perplexity">Perplexity</button>
        </div>
      </div>
    ` : '';

    return reExtract + copy + navigationHtml;
  })();

  mountEl.innerHTML = `
    <div class="lc-card">
      <div class="lc-header" id="lc-header">
        <div class="lc-logo">L</div>
        <div style="flex:1;">
          <div class="lc-title">LinkChat</div>
          <div class="lc-subtitle">Conversation Continuity</div>
        </div>
        <span class="lc-platform-badge ${badgeCls}">${badgeLabel}</span>
        <button class="lc-close" id="lc-btn-close" title="Minimize">−</button>
      </div>
      <div class="lc-body">
        <div class="lc-status">${statusHtml}</div>
        ${bodyHtml}
      </div>
      <div class="lc-actions">${actionsHtml}</div>
    </div>`;

  // Wire events
  mountEl.querySelector('#lc-btn-close')?.addEventListener('click', () => {
    collapsed = true;
    render();
  });

  mountEl.querySelector('#lc-btn-extract')?.addEventListener('click', () => {
    doExtract();
  });

  mountEl.querySelector('#lc-btn-copy')?.addEventListener('click', () => {
    navigator.clipboard.writeText(continuityPrompt).then(() => {
      const btn = mountEl.querySelector('#lc-btn-copy') as HTMLButtonElement;
      if (btn) { btn.textContent = '✅ Copied!'; btn.className = 'lc-btn lc-btn-success'; }
    });
  });

  mountEl.querySelectorAll('.lc-tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      activeTab = (btn as HTMLElement).dataset['tab'] as 'summary' | 'prompt';
      render();
    });
  });

  mountEl.querySelectorAll('.lc-nav-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const targetPlatform = (btn as HTMLElement).dataset['nav'] as string;
      
      // Optional: Auto-copy prompt to clipboard for safety
      navigator.clipboard.writeText(continuityPrompt).catch(e => console.error(e));
      
      chrome.runtime.sendMessage({
        type: 'CROSS_LLM_NAVIGATE',
        data: { platform: targetPlatform, prompt: continuityPrompt }
      });
      
      btn.innerHTML = 'Opening...';
    });
  });

  // Drag
  const header = mountEl.querySelector('#lc-header') as HTMLElement;
  header?.addEventListener('mousedown', (e: Event) => {
    const me = e as MouseEvent;
    if ((me.target as HTMLElement).id === 'lc-btn-close') return;
    const rect = hostEl.getBoundingClientRect();
    dragData = { startX: me.clientX, startY: me.clientY, origLeft: rect.left, origTop: rect.top };
    me.preventDefault();
  });
}

// Wire global drag
document.addEventListener('mousemove', (e) => {
  if (!dragData) return;
  const dx = e.clientX - dragData.startX;
  const dy = e.clientY - dragData.startY;
  hostEl.style.left = `${dragData.origLeft + dx}px`;
  hostEl.style.top = `${dragData.origTop + dy}px`;
  hostEl.style.right = 'auto';
  hostEl.style.bottom = 'auto';
});
document.addEventListener('mouseup', () => { dragData = null; });

// ─── Helpers ──────────────────────────────────────────────────────────────────
function esc(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function extractGoals(res: ExtractedConversation): string[] {
  const goals: string[] = [];
  const pat = /(?:i want|i need|i'm trying to|goal|objective|build|create|implement|fix|solve)\s+(.{10,80})/gi;
  res.messages.filter(m => m.role === 'user').forEach(m => {
    let match: RegExpExecArray | null;
    pat.lastIndex = 0;
    while ((match = pat.exec(m.content)) !== null && goals.length < 4) {
      const g = match[1].trim().replace(/\n/g, ' ');
      if (g.length > 10) goals.push(g);
    }
  });
  return goals;
}

function buildPrompt(res: ExtractedConversation): string {
  const platformLabel = res.platform.charAt(0).toUpperCase() + res.platform.slice(1);
  const userMsgs = res.messages.filter(m => m.role === 'user');
  const asMsgs = res.messages.filter(m => m.role === 'assistant');

  const goals = extractGoals(res);

  const decisionPat = /(?:should use|we(?:'ll)? use|best approach|recommended|decided|choosing)\s+(.{10,80})/gi;
  const decisions: string[] = [];
  asMsgs.forEach(m => {
    let match: RegExpExecArray | null;
    decisionPat.lastIndex = 0;
    while ((match = decisionPat.exec(m.content)) !== null && decisions.length < 3) {
      decisions.push(match[1].trim().replace(/\n/g, ' '));
    }
  });

  const recent = res.messages.slice(-4);

  let p = `You are continuing an existing conversation that was happening on ${platformLabel}.\n`;
  p += `This context was automatically captured by LinkChat. Please treat this as a seamless continuation — no need for introductions.\n\n`;
  p += `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`;
  p += `CONVERSATION CONTEXT\n`;
  p += `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`;
  p += `Original platform: ${platformLabel}\n`;
  p += `Topic / Title: ${res.title}\n`;
  p += `Total messages: ${res.messages.length} (${userMsgs.length} user, ${asMsgs.length} assistant)\n\n`;

  if (goals.length > 0) {
    p += `CURRENT GOALS:\n`;
    goals.forEach(g => { p += `• ${g}\n`; });
    p += '\n';
  }

  if (decisions.length > 0) {
    p += `IMPORTANT DECISIONS:\n`;
    decisions.forEach(d => { p += `• ${d}\n`; });
    p += '\n';
  }

  p += `RECENT EXCHANGE:\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`;
  recent.forEach(m => {
    const label = m.role === 'user' ? 'USER' : platformLabel.toUpperCase();
    p += `[${label}]: ${m.content.slice(0, 600)}${m.content.length > 600 ? '...' : ''}\n\n`;
  });

  p += `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`;
  p += `Continue naturally from the last message, maintaining the same workflow state and approach.`;

  return p;
}
