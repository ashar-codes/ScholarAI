import { useState } from 'react';
import { FileText, ChevronRight } from 'lucide-react';
import { api } from '../services/api';
import ResultPanel from './ResultPanel';

export default function SectionPanel({ paper, provider, mode }) {
  const [active, setActive] = useState(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [err, setErr] = useState(null);

  const run = async (sectionName) => {
    setActive(sectionName); setBusy(true); setErr(null); setResult(null);
    try {
      const res = await api.summarize(paper.paper_id, sectionName, provider, mode);
      setResult(res.payload);
    } catch (e) { setErr(e.message); }
    finally { setBusy(false); }
  };

  return (
    <div className="col">
      <div className="card">
        <div className="row spread" style={{ marginBottom: 14 }}>
          <h2 style={{ margin: 0 }}>Detected Sections ({paper.sections.length})</h2>
          <div style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>
            Click a section to generate a structured summary
          </div>
        </div>
        <div className="section-grid">
          {paper.sections.map((s) => (
            <div key={s.name + s.title} className="section-tile" onClick={() => run(s.name)}>
              <div className="label">
                <FileText size={11} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                {s.name.replace('_', ' ')}
              </div>
              <h4>{s.title}</h4>
              <div className="preview">{s.preview}</div>
              <div className="meta row spread">
                <span>{s.word_count} words</span>
                <ChevronRight size={12} />
              </div>
            </div>
          ))}
        </div>
      </div>

      {(busy || result || err) && (
        <ResultPanel
          title={`Summary: ${active}`}
          busy={busy}
          error={err}
          payload={result}
          renderSingle={(r) => (
            <>
              <p style={{ fontSize: 14, lineHeight: 1.65 }}>{r.summary}</p>
              {r.key_terms?.length > 0 && (
                <div style={{ marginTop: 12 }}>
                  <h3>Key Terms</h3>
                  <div className="row" style={{ flexWrap: 'wrap', gap: 6 }}>
                    {r.key_terms.map((t) => (
                      <span key={t} className="badge badge-success">{t}</span>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        />
      )}
    </div>
  );
}
