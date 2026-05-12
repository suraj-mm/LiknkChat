import { useEffect, useState } from 'react';
import { useChatStore } from '../popup/store';
import { ContinuityEngine, type ContextSummary } from '../lib/continuity/ContinuityEngine';
import type { Chat } from '../types/chat';

type View = 'list' | 'detail';

const PLATFORM_COLORS: Record<string, string> = {
  chatgpt: 'bg-emerald-500',
  claude: 'bg-orange-400',
  gemini: 'bg-blue-500',
};
const PLATFORM_LABELS: Record<string, string> = {
  chatgpt: 'ChatGPT',
  claude: 'Claude',
  gemini: 'Gemini',
};

export default function App() {
  const { chats, loading, loadChats, deleteChat } = useChatStore();
  const [view, setView] = useState<View>('list');
  const [selectedChat, setSelectedChat] = useState<Chat | null>(null);
  const [summary, setSummary] = useState<ContextSummary | null>(null);
  const [continuityPrompt, setContinuityPrompt] = useState('');
  const [extracting, setExtracting] = useState(false);
  const [copyDone, setCopyDone] = useState(false);
  const [status, setStatus] = useState('');

  useEffect(() => {
    loadChats();
    // Refresh every 5s to pick up new extractions
    const interval = setInterval(loadChats, 5000);
    return () => clearInterval(interval);
  }, [loadChats]);

  // ── Extract Current Conversation ──────────────────────────────────────────
  const handleExtract = () => {
    setExtracting(true);
    setStatus('Extracting conversation…');
    chrome.runtime.sendMessage({ type: 'EXTRACT_NOW' }, (res) => {
      setExtracting(false);
      if (res?.success === false) {
        setStatus('⚠️ Not on a supported page. Open ChatGPT, Claude, or Gemini first.');
      } else {
        setStatus('✅ Extraction requested — refreshing…');
        setTimeout(() => { loadChats(); setStatus(''); }, 2500);
      }
    });
  };

  // ── Open Chat Detail ──────────────────────────────────────────────────────
  const openDetail = (chat: Chat) => {
    setSelectedChat(chat);
    const s = ContinuityEngine.summarize(chat);
    setSummary(s);
    setContinuityPrompt(ContinuityEngine.generateContinuityPrompt(chat));
    setView('detail');
  };

  // ── Copy prompt ───────────────────────────────────────────────────────────
  const copyPrompt = () => {
    navigator.clipboard.writeText(continuityPrompt).then(() => {
      setCopyDone(true);
      setTimeout(() => setCopyDone(false), 2000);
    });
  };

  // ── Inject into active tab ────────────────────────────────────────────────
  const injectPrompt = () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const tabId = tabs[0]?.id;
      if (!tabId) return;
      chrome.scripting.executeScript({
        target: { tabId },
        func: (text: string) => {
          const el = document.querySelector('textarea, [contenteditable="true"]') as HTMLElement;
          if (el instanceof HTMLTextAreaElement) {
            el.value = text;
            el.dispatchEvent(new Event('input', { bubbles: true }));
          } else if (el) {
            el.innerText = text;
            el.dispatchEvent(new Event('input', { bubbles: true }));
          }
        },
        args: [continuityPrompt],
      });
    });
  };

  // ── DETAIL VIEW ───────────────────────────────────────────────────────────
  if (view === 'detail' && selectedChat) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex flex-col font-sans">
        {/* Header */}
        <div className="flex items-center gap-3 px-4 py-4 border-b border-slate-800">
          <button
            onClick={() => { setView('list'); setContinuityPrompt(''); setSummary(null); }}
            className="text-slate-400 hover:text-white transition-colors"
          >
            ← Back
          </button>
          <div className={`w-2.5 h-2.5 rounded-full ${PLATFORM_COLORS[selectedChat.platform]}`} />
          <h2 className="font-semibold text-sm text-white truncate flex-1">{selectedChat.title}</h2>
          <span className="text-xs text-slate-500">{selectedChat.messages.length} msgs</span>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Summary Section */}
          {summary && (
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
              <h3 className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-3">Context Summary</h3>

              {summary.goals.length > 0 && (
                <div className="mb-3">
                  <div className="text-xs text-blue-400 font-semibold mb-1">🎯 Goals</div>
                  {summary.goals.slice(0, 3).map((g, i) => (
                    <p key={i} className="text-xs text-slate-300 leading-relaxed">• {g}</p>
                  ))}
                </div>
              )}

              {summary.decisions.length > 0 && (
                <div className="mb-3">
                  <div className="text-xs text-purple-400 font-semibold mb-1">⚡ Key Decisions</div>
                  {summary.decisions.slice(0, 3).map((d, i) => (
                    <p key={i} className="text-xs text-slate-300 leading-relaxed">• {d}</p>
                  ))}
                </div>
              )}

              {summary.tasks.length > 0 && (
                <div className="mb-3">
                  <div className="text-xs text-amber-400 font-semibold mb-1">📋 Tasks</div>
                  {summary.tasks.slice(0, 3).map((t, i) => (
                    <p key={i} className="text-xs text-slate-300 leading-relaxed">• {t}</p>
                  ))}
                </div>
              )}

              <div className="text-xs text-slate-500 mt-2 pt-2 border-t border-slate-800">{summary.progress}</div>
            </div>
          )}

          {/* Continuity Prompt */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
            <h3 className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-3">Continuity Prompt</h3>
            <pre className="text-xs text-slate-300 whitespace-pre-wrap leading-relaxed max-h-56 overflow-y-auto font-mono">
              {continuityPrompt}
            </pre>
          </div>
        </div>

        {/* Actions */}
        <div className="p-4 border-t border-slate-800 space-y-2">
          <button
            onClick={copyPrompt}
            className="w-full py-2.5 rounded-lg font-medium text-sm bg-blue-600 hover:bg-blue-500 text-white transition-all active:scale-[0.98]"
          >
            {copyDone ? '✅ Copied!' : '📋 Copy Continuity Prompt'}
          </button>
          <button
            onClick={injectPrompt}
            className="w-full py-2.5 rounded-lg font-medium text-sm bg-purple-700 hover:bg-purple-600 text-white transition-all active:scale-[0.98]"
          >
            ⚡ Inject into Current Tab
          </button>
          <button
            onClick={() => { deleteChat(selectedChat.id); setView('list'); }}
            className="w-full py-2 rounded-lg font-medium text-xs text-slate-500 hover:text-red-400 transition-colors"
          >
            Delete Conversation
          </button>
        </div>
      </div>
    );
  }

  // ── LIST VIEW ─────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col font-sans">
      {/* Header */}
      <div className="flex items-center gap-2 px-4 py-4 border-b border-slate-800">
        <div className="w-7 h-7 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-sm font-bold">L</div>
        <div>
          <h1 className="text-sm font-bold text-white leading-none">LinkChat</h1>
          <p className="text-xs text-slate-500">Conversation Continuity</p>
        </div>
        <div className="ml-auto flex items-center gap-1.5">
          {chats.length > 0 && (
            <span className="text-xs bg-slate-800 text-slate-400 px-2 py-0.5 rounded-full">{chats.length} saved</span>
          )}
        </div>
      </div>

      {/* Extract Action */}
      <div className="px-4 pt-4">
        <button
          onClick={handleExtract}
          disabled={extracting}
          className="w-full py-3 rounded-xl font-semibold text-sm bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 disabled:opacity-60 text-white shadow-lg transition-all active:scale-[0.98] flex items-center justify-center gap-2"
        >
          {extracting
            ? <><span className="animate-spin">⟳</span> Extracting…</>
            : <>⬇ Extract Current Conversation</>}
        </button>
        {status && (
          <p className="text-xs text-slate-400 mt-2 text-center">{status}</p>
        )}
      </div>

      {/* Chat List */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
        {loading && chats.length === 0 ? (
          <div className="text-center text-slate-500 text-sm mt-12">Loading…</div>
        ) : chats.length === 0 ? (
          <div className="mt-8 border border-dashed border-slate-800 rounded-xl p-6 text-center">
            <div className="text-3xl mb-2">🔗</div>
            <div className="text-sm text-slate-400 font-medium">No conversations saved yet</div>
            <div className="text-xs text-slate-600 mt-1">
              Open ChatGPT, Claude, or Gemini, then click Extract above.
            </div>
          </div>
        ) : (
          chats.map(chat => (
            <div
              key={chat.id}
              onClick={() => openDetail(chat)}
              className="bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-xl p-4 cursor-pointer transition-all active:scale-[0.98] group"
            >
              <div className="flex items-start gap-3">
                <div className={`w-2.5 h-2.5 rounded-full mt-1 shrink-0 ${PLATFORM_COLORS[chat.platform]}`} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-slate-200 group-hover:text-white transition-colors truncate">
                      {chat.title}
                    </span>
                    <span className="text-xs text-slate-600 shrink-0">
                      {PLATFORM_LABELS[chat.platform]}
                    </span>
                  </div>
                  <div className="flex items-center justify-between mt-1.5">
                    <span className="text-xs text-slate-600">
                      {new Date(chat.updatedAt).toLocaleDateString()} · {chat.messages.length} messages
                    </span>
                    <span className="text-xs text-blue-500 group-hover:text-blue-400 transition-colors">View →</span>
                  </div>
                  {/* Message preview */}
                  {chat.messages[0] && (
                    <p className="text-xs text-slate-500 mt-1.5 line-clamp-2 leading-relaxed">
                      {chat.messages[0].content.substring(0, 100)}…
                    </p>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Footer hint */}
      <div className="px-4 py-3 border-t border-slate-800 text-center">
        <p className="text-xs text-slate-600">Supports ChatGPT · Claude · Gemini</p>
      </div>
    </div>
  );
}
