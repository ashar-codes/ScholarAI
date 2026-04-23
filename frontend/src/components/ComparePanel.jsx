import { useState } from 'react';
import { GitCompare } from 'lucide-react';
import { api } from '../services/api';

const COLORS = { groq: '#f97316', openai: '#059669', gemini: '#3b82f6', anthropic: '#a855f7' };

export default function ComparePanel({ paper }) {
  const [section, setSection] = useState(paper.sections[0]?.name || '');
  const [task, setTask] = useState('summarize');
  const [busy, setBusy] = useState(false);
  const [data, setData] = useState(null);
  const [err, setErr] = useState(null);

  const run = async () => {
    setBusy(true); setErr(null); setData(null);
    try {
      const fn = task === 'summarize' ? api.summarize : api.rewrite;
      const res = await fn(paper.paper_id, section, 'groq', 'compare');
      setData(res.payload);
    } catch (e) { setErr(e.message); }
    finally { setBusy(false); }
  };

  return (
    <div className="col">
      <div className="card">
        <h2>Cross-Model Comparison</h2>
        <p style={{ fontSize: 12.5, color: 'var(--color-text-muted)', marginBottom: 12 }}>
          Runs the same prompt against Groq, OpenAI, Gemini, and Anthropic concurrently.
        </p>
        <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
          <select value={task} onChange={(e) => setTask(e.target.value)}>
            <option value="summarize">Summarization</option>
            <option value="rewrite">Rewriting</option>
          </select>
          <select value={section} onChange={(e) => setSection(e.target.value)}>
            {paper.sections.map((s) => (
              <option key={s.name + s.title} value={s.name}>
                {s.title} ({s.word_count} words)
              </option>
            ))}
          </select>
          <button className="btn btn-primary" onClick={run} disabled={busy}>
            {busy ? <div className="spinner" /> : <GitCompare size={14} />}
            Run Comparison
          </button>
        </div>
      </div>

      {err && <div className="card"><div className="badge badge-danger">{err}</div></div>}

      {data && task === 'summarize' && (
        <div className="card">
          <h2>Summary across all providers</h2>
          <div className="compare-grid four">
            {Object.entries(data.results).map(([prov, r]) => (
              <div key={prov} className="compare-pane">
                <div className="pane-header">
                  <span className="provider-tag" style={{
                    background: `${COLORS[prov]}20`, color: COLORS[prov],
                  }}>{prov.toUpperCase()}</span>
                  <span style={{ fontSize: 11 }}>{r._meta?.model}</span>
                </div>
                <div className="pane-body">{r.summary || '(no output)'}</div>
                <div className="pane-footer">
                  <span>{r._meta?.latency_ms} ms</span>
                  <span>{r._meta?.prompt_tokens + r._meta?.completion_tokens} tokens</span>
                  <span>${r._meta?.cost_usd?.toFixed(5)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {data && task === 'rewrite' && (
        <>
          <div className="card">
            <h2>Original</h2>
            <div style={{
              padding: 12, background: 'var(--color-surface-2)',
              borderRadius: 8, fontSize: 13, lineHeight: 1.6,
              maxHeight: 200, overflowY: 'auto',
            }}>{data.original}</div>
          </div>
          <div className="card">
            <h2>Rewrites compared</h2>
            <div className="compare-grid four">
              {Object.entries(data.results).map(([prov, r]) => (
                <div key={prov} className="compare-pane">
                  <div className="pane-header">
                    <span className="provider-tag" style={{
                      background: `${COLORS[prov]}20`, color: COLORS[prov],
                    }}>{prov.toUpperCase()}</span>
                    <span style={{ fontSize: 11 }}>
                      Plag ↓ {r.metrics?.plagiarism_reduction_pct}%
                    </span>
                  </div>
                  <div className="pane-body">{r.rewritten || '(no output)'}</div>
                  <div className="pane-footer">
                    <span>F: {r.metrics?.readability_flesch}</span>
                    <span>Coh: {r.metrics?.coherence}</span>
                    <span>{r._meta?.latency_ms} ms</span>
                    <span>${r._meta?.cost_usd?.toFixed(5)}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
