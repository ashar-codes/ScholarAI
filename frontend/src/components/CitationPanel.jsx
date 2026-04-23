import { useState } from 'react';
import { BookMarked, Copy, Check } from 'lucide-react';
import { api } from '../services/api';
import { MetaFooter } from './ResultPanel';

export default function CitationPanel({ paper, provider }) {
  const [passage, setPassage] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [err, setErr] = useState(null);
  const [copied, setCopied] = useState(null);

  const run = async () => {
    if (!passage.trim()) return;
    setBusy(true); setErr(null); setResult(null);
    try {
      const res = await api.citation(paper.paper_id, passage, provider);
      setResult(res.payload);
    } catch (e) { setErr(e.message); }
    finally { setBusy(false); }
  };

  const copy = (text, key) => {
    navigator.clipboard.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(null), 1500);
  };

  const cite = result?.result;

  return (
    <div className="col">
      <div className="card">
        <h2>Citation Generator (APA 7)</h2>
        <p style={{ fontSize: 12.5, color: 'var(--color-text-muted)', marginBottom: 12 }}>
          Paste a short passage from the paper to generate the APA reference entry and
          in-text citation forms.
        </p>
        <textarea
          rows={5}
          placeholder="Paste a passage (1–3 sentences)…"
          value={passage}
          onChange={(e) => setPassage(e.target.value)}
          style={{ width: '100%', resize: 'vertical' }}
        />
        <div style={{ marginTop: 10 }}>
          <button className="btn btn-primary" onClick={run} disabled={busy || !passage.trim()}>
            {busy ? <div className="spinner" /> : <BookMarked size={14} />}
            Generate Citation
          </button>
        </div>
      </div>

      {err && <div className="card"><div className="badge badge-danger">{err}</div></div>}

      {cite && (
        <div className="card">
          <h2>Output</h2>
          <CiteRow label="Reference Entry"
                   text={cite.reference_entry}
                   copied={copied === 'ref'}
                   onCopy={() => copy(cite.reference_entry, 'ref')} />
          <CiteRow label="Parenthetical"
                   text={cite.parenthetical}
                   copied={copied === 'par'}
                   onCopy={() => copy(cite.parenthetical, 'par')} />
          <CiteRow label="Narrative"
                   text={cite.narrative}
                   copied={copied === 'nar'}
                   onCopy={() => copy(cite.narrative, 'nar')} />

          {cite.suggested_supporting_work_types?.length > 0 && (
            <>
              <h3 style={{ marginTop: 16 }}>Suggested Supporting Work</h3>
              <ul style={{ paddingLeft: 20 }}>
                {cite.suggested_supporting_work_types.map((s, i) =>
                  <li key={i} style={{ marginBottom: 4, fontSize: 13 }}>{s}</li>
                )}
              </ul>
            </>
          )}
          {result._meta && <MetaFooter meta={result._meta} />}
        </div>
      )}
    </div>
  );
}

function CiteRow({ label, text, copied, onCopy }) {
  return (
    <div style={{ marginBottom: 12 }}>
      <div className="metric-label" style={{ marginBottom: 6 }}>{label}</div>
      <div className="row" style={{ alignItems: 'flex-start', gap: 8 }}>
        <div style={{
          flex: 1, padding: 10,
          background: 'var(--color-surface-2)', borderRadius: 6,
          fontFamily: 'var(--font-mono)', fontSize: 12,
        }}>{text}</div>
        <button className="btn btn-ghost" onClick={onCopy}>
          {copied ? <Check size={14} color="#059669" /> : <Copy size={14} />}
        </button>
      </div>
    </div>
  );
}
