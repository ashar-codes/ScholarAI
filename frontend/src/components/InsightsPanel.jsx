import { useState } from 'react';
import { Lightbulb, TrendingUp, AlertTriangle } from 'lucide-react';
import { api } from '../services/api';
import { MetaFooter } from './ResultPanel';

export default function InsightsPanel({ paper, provider, mode }) {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [err, setErr] = useState(null);

  const run = async () => {
    setBusy(true); setErr(null); setResult(null);
    try {
      const res = await api.insights(paper.paper_id, provider, mode === 'compare' ? 'single' : mode);
      setResult(res.payload);
    } catch (e) { setErr(e.message); }
    finally { setBusy(false); }
  };

  const insights = result?.result;

  return (
    <div className="col">
      <div className="card">
        <div className="row spread">
          <div>
            <h2 style={{ marginBottom: 4 }}>Key Contributions & Insights</h2>
            <p style={{ fontSize: 12.5, color: 'var(--color-text-muted)' }}>
              Extracts novel contributions, quantitative findings, and acknowledged limitations.
            </p>
          </div>
          <button className="btn btn-primary" onClick={run} disabled={busy}>
            {busy ? <div className="spinner" /> : <Lightbulb size={14} />}
            Extract Insights
          </button>
        </div>
      </div>

      {err && <div className="card"><div className="badge badge-danger">{err}</div></div>}

      {insights && (
        <>
          <div className="card">
            <h2>Contributions</h2>
            {insights.contributions?.length ? (
              <div className="contribution-list">
                {insights.contributions.map((c, i) => (
                  <div key={i} className="contribution-item">
                    <div className="ctype">{c.type}</div>
                    <div className="cstmt">{c.statement}</div>
                  </div>
                ))}
              </div>
            ) : <div className="empty-state">No contributions extracted.</div>}
          </div>

          <div className="card">
            <h2><TrendingUp size={14} style={{ verticalAlign: 'middle' }} /> Quantitative Findings</h2>
            {insights.quantitative_findings?.length ? (
              <ul style={{ paddingLeft: 20 }}>
                {insights.quantitative_findings.map((f, i) =>
                  <li key={i} style={{ marginBottom: 6, fontSize: 13.5 }}>{f}</li>
                )}
              </ul>
            ) : <div style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>None reported.</div>}
          </div>

          <div className="card">
            <h2><AlertTriangle size={14} style={{ verticalAlign: 'middle' }} /> Primary Limitation</h2>
            <p style={{ fontSize: 13.5 }}>{insights.primary_limitation}</p>
            <div style={{ marginTop: 14 }}>
              <div className="badge badge-warn">
                Novelty score (LLM estimate): {insights.novelty_score}/10
              </div>
            </div>
            {result._meta && <MetaFooter meta={result._meta} />}
          </div>
        </>
      )}
    </div>
  );
}
