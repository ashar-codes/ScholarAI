import { Cpu, Clock, DollarSign } from 'lucide-react';

const PROVIDER_COLORS = {
  groq: '#f97316', openai: '#059669',
  gemini: '#3b82f6', anthropic: '#a855f7',
};

export default function ResultPanel({ title, busy, error, payload, renderSingle }) {
  return (
    <div className="card">
      <h2>{title}</h2>
      {busy && (
        <div className="row" style={{ gap: 10, padding: '24px 0' }}>
          <div className="spinner" />
          <span style={{ color: 'var(--color-text-muted)', fontSize: 13 }}>
            Working — invoking model(s)…
          </span>
        </div>
      )}
      {error && <div className="badge badge-danger">{error}</div>}
      {!busy && !error && payload && (
        payload.mode === 'compare'
          ? <CompareGrid payload={payload} renderSingle={renderSingle} />
          : <SingleView payload={payload} renderSingle={renderSingle} />
      )}
    </div>
  );
}

function SingleView({ payload, renderSingle }) {
  const result = payload.result || payload;
  return (
    <>
      {renderSingle ? renderSingle(result, payload) : (
        <pre style={{
          fontFamily: 'var(--font-mono)', fontSize: 12,
          background: 'var(--color-surface-2)', padding: 12,
          borderRadius: 8, overflow: 'auto', whiteSpace: 'pre-wrap',
        }}>{JSON.stringify(result, null, 2)}</pre>
      )}
      {payload._meta && <MetaFooter meta={payload._meta} />}
    </>
  );
}

function CompareGrid({ payload, renderSingle }) {
  const entries = Object.entries(payload.results || {});
  const cls = entries.length === 3 ? 'three' : entries.length === 4 ? 'four' : '';
  return (
    <div className={`compare-grid ${cls}`}>
      {entries.map(([provider, data]) => (
        <div key={provider} className="compare-pane">
          <div className="pane-header">
            <span className="provider-tag" style={{
              background: `${PROVIDER_COLORS[provider]}20`,
              color: PROVIDER_COLORS[provider],
            }}>
              <Cpu size={11} /> {provider.toUpperCase()}
            </span>
            <span style={{ fontSize: 11, color: 'var(--color-text-subtle)' }}>
              {data._meta?.model || '—'}
            </span>
          </div>
          <div className="pane-body">
            {renderSingle ? renderSingle(data, { _meta: data._meta }) : (
              <pre style={{ fontSize: 12, whiteSpace: 'pre-wrap' }}>
                {JSON.stringify(data, null, 2)}
              </pre>
            )}
          </div>
          {data._meta && (
            <div className="pane-footer">
              <span><Clock size={10} /> {data._meta.latency_ms} ms</span>
              <span>tokens: {data._meta.prompt_tokens + data._meta.completion_tokens}</span>
              <span><DollarSign size={10} /> {data._meta.cost_usd?.toFixed(5) || '0.00000'}</span>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

export function MetaFooter({ meta }) {
  return (
    <div style={{
      marginTop: 14, padding: '8px 12px',
      background: 'var(--color-surface-2)', borderRadius: 6,
      fontFamily: 'var(--font-mono)', fontSize: 11,
      color: 'var(--color-text-muted)',
      display: 'flex', gap: 16, flexWrap: 'wrap',
    }}>
      <span>{meta.provider} · {meta.model}</span>
      <span>{meta.latency_ms} ms</span>
      <span>{meta.prompt_tokens + meta.completion_tokens} tokens</span>
      <span>${meta.cost_usd?.toFixed(5)}</span>
    </div>
  );
}
