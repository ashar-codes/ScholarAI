import { FileText, FileSearch, Edit3, Lightbulb, BookMarked, GitCompare, Sparkles } from 'lucide-react';

const ITEMS = [
  { id: 'upload',   label: 'Upload Paper',   icon: FileText },
  { id: 'sections', label: 'Sections',       icon: FileSearch },
  { id: 'rewrite',  label: 'Rewrite',        icon: Edit3 },
  { id: 'insights', label: 'Insights',       icon: Lightbulb },
  { id: 'cite',     label: 'Citations',      icon: BookMarked },
  { id: 'compare',  label: 'Compare Models', icon: GitCompare },
];

export default function Sidebar({ active, onChange, paperLoaded }) {
  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="logo">S</div>
        <span>ScholarAI</span>
      </div>

      <nav className="nav">
        {ITEMS.map(({ id, label, icon: Icon }) => {
          const disabled = id !== 'upload' && !paperLoaded;
          return (
            <button
              key={id}
              className={active === id ? 'active' : ''}
              onClick={() => !disabled && onChange(id)}
              style={disabled ? { opacity: 0.4, cursor: 'not-allowed' } : {}}
            >
              <Icon size={16} />
              {label}
            </button>
          );
        })}
      </nav>

      <div className="sidebar-footer">
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
          <Sparkles size={12} />
          <strong>Multi-LLM</strong>
        </div>
        Groq · OpenAI · Gemini · Anthropic
      </div>
    </aside>
  );
}
