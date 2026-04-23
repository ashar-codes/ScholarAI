import { Cpu, Zap } from 'lucide-react';

export default function Topbar({ title, providers, provider, setProvider, mode, setMode }) {
  return (
    <header className="topbar">
      <h1>{title}</h1>
      <div className="controls">
        <div className="row" style={{ gap: 8 }}>
          <Cpu size={14} color="#475569" />
          <select value={provider} onChange={(e) => setProvider(e.target.value)}>
            {providers.map((p) => (
              <option key={p.name} value={p.name}>
                {p.name.toUpperCase()} · {p.model}{!p.configured ? ' (mock)' : ''}
              </option>
            ))}
          </select>
        </div>
        <div className="row" style={{ gap: 8 }}>
          <Zap size={14} color="#475569" />
          <select value={mode} onChange={(e) => setMode(e.target.value)}>
            <option value="single">Single Model</option>
            <option value="auto">Auto Mode</option>
            <option value="compare">Compare Mode</option>
          </select>
        </div>
      </div>
    </header>
  );
}
