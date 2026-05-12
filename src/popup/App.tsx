export default function App() {
  return (
    <div style={{
      width: '400px', minHeight: '200px', background: '#0f172a',
      color: 'white', padding: '24px', fontFamily: 'sans-serif',
      display: 'flex', flexDirection: 'column', gap: '12px'
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        <div style={{
          width: 32, height: 32, borderRadius: '50%',
          background: 'linear-gradient(135deg,#3b82f6,#8b5cf6)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontWeight: 700, fontSize: 15, color: 'white'
        }}>L</div>
        <div>
          <div style={{ fontWeight: 700, fontSize: 15 }}>LinkChat</div>
          <div style={{ fontSize: 11, color: '#64748b' }}>Cross-LLM Continuity</div>
        </div>
      </div>
      <div style={{
        background: '#1e293b', border: '1px solid #334155', borderRadius: 10,
        padding: '10px 14px', fontSize: 12, color: '#94a3b8', lineHeight: 1.6
      }}>
        <div style={{ color: '#22c55e', fontWeight: 600, marginBottom: 6 }}>✓ Extension Active</div>
        <div>Open ChatGPT, Claude, Gemini, or Perplexity — the <strong>LinkChat overlay</strong> appears automatically on the page.</div>
        <div style={{ marginTop: 8, color: '#475569' }}>The overlay lets you extract conversations and generate continuity prompts to switch LLMs seamlessly.</div>
      </div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {['ChatGPT', 'Claude', 'Gemini', 'Perplexity'].map(p => (
          <span key={p} style={{
            padding: '3px 10px', borderRadius: 20, fontSize: 11,
            background: '#1e293b', border: '1px solid #334155', color: '#64748b'
          }}>{p}</span>
        ))}
      </div>
    </div>
  );
}
