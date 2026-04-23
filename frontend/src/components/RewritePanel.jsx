import { useState } from 'react';
import { Edit3 } from 'lucide-react';
import { api } from '../services/api';
import { MetaFooter } from './ResultPanel';

const COLORS = { groq: '#f97316', openai: '#059669', gemini: '#3b82f6', anthropic: '#a855f7' };

export default function RewritePanel({ paper, provider, mode }) {
  const [section, setSection] = useState(paper.sections[0]?.name || '');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [err, setErr] = useState(null);

  const run = async () => {
    setBusy(true); setErr(null); setResult(null);
    try {
      const res = await api.rewrite(paper.paper_id, section, provider, mode);
      setResult(res.payload);
    } catch (e) { setErr(e.message); }
    finally { setBusy(false); }
  };

  return (
    <div className="col">
      <div className="card">
        <h2>Plagiarism-Free Rewriter</h2>
        <div className="row" style={{ gap: 10, marginBottom: 4 }}>
          <select value={section} onChange={(e) => setSection(e.target.value)}
                  style={{ flex: 1, maxWidth: 320 }}>
            {paper.sections.map((s) => (
              <option key={s.name + s.title} value={s.name}>
                {s.title} ({s.word_count} words)
              </option>
            ))}
          </select>
          <button className="btn btn-primary" onClick={run} disabled={busy || !section}>
            {busy ? <div className="spinner" /> : <Edit3 size={14} />}
            Rewrite
          </button>
        </div>
      </div>

      {err && <div className="card"><div className="badge badge-danger">{err}</div></div>}

      {result && result.mode !== 'compare' && (
        <SingleRewrite payload={result} />
      )}
      {result && result.mode === 'compare' && (
        <CompareRewrite payload={result} />
      )}
    </div>
  );
}

function SingleRewrite({ payload }) {
  const m = payload.metrics || {};
  return (
    <>
      <div className="card">
        <h2>Side-by-Side</h2>
        <div className="compare-grid">
          <div className="compare-pane">
            <div className="pane-header"><span>ORIGINAL</span></div>
            <div className="pane-body">{payload.original}</div>
          </div>
          <div className="compare-pane">
            <div className="pane-header">
              <span>REWRITTEN</span>
              <span className="provider-tag">{payload.provider}</span>
            </div>
            <div className="pane-body">{payload.rewritten}</div>
          </div>
        </div>
      </div>

      <div className="card">
        <h2>Evaluation Metrics</h2>
        <div className="metrics-grid">
          <Metric label="Plagiarism Reduction" value={`${m.plagiarism_reduction_pct ?? 0}%`}
                  good={m.plagiarism_reduction_pct >= 70} />
          <Metric label="N-gram Overlap (4)" value={(m.ngram_overlap_4 * 100).toFixed(1) + '%'}
                  good={m.ngram_overlap_4 < 0.3} />
          <Metric label="Readability (Flesch)" value={m.readability_flesch}
                  sub="0–100, higher = easier" />
          <Metric label="Grade Level" value={m.grade_level} sub="Flesch-Kincaid" />
          <Metric label="Coherence" value={m.coherence} sub="adj-sentence cosine" />
          <Metric label="Compression" value={`×${m.compression_ratio}`} sub={`${m.rewritten_words} words`} />
        </div>
        {payload._meta && <MetaFooter meta={payload._meta} />}
      </div>
    </>
  );
}

function CompareRewrite({ payload }) {
  const entries = Object.entries(payload.results);
  return (
    <>
      <div className="card">
        <h2>Original Passage</h2>
        <div style={{ padding: 12, background: 'var(--color-surface-2)',
                      borderRadius: 8, fontSize: 13, lineHeight: 1.6,
                      maxHeight: 200, overflowY: 'auto' }}>
          {payload.original}
        </div>
      </div>
      <div className="card">
        <h2>Model Comparison</h2>
        <div className={`compare-grid ${entries.length === 4 ? 'four' : ''}`}>
          {entries.map(([prov, d]) => (
            <div key={prov} className="compare-pane">
              <div className="pane-header">
                <span className="provider-tag" style={{
                  background: `${COLORS[prov]}20`, color: COLORS[prov],
                }}>{prov.toUpperCase()}</span>
                <span style={{ fontSize: 11 }}>
                  Plag. ↓ {d.metrics?.plagiarism_reduction_pct}%
                </span>
              </div>
              <div className="pane-body">{d.rewritten || '—'}</div>
              <div className="pane-footer">
                <span>F: {d.metrics?.readability_flesch}</span>
                <span>Coh: {d.metrics?.coherence}</span>
                <span>{d._meta?.latency_ms} ms</span>
                <span>${d._meta?.cost_usd?.toFixed(5)}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

function Metric({ label, value, sub, good }) {
  return (
    <div className="metric-tile">
      <div className="metric-label">{label}</div>
      <div className="metric-value" style={good !== undefined ?
        { color: good ? 'var(--color-success)' : 'var(--color-warning)' } : {}}>
        {value}
      </div>
      {sub && <div className="metric-sub">{sub}</div>}
    </div>
  );
}
