import { useEffect, useState } from 'react';
import Sidebar from './components/Sidebar';
import Topbar from './components/Topbar';
import UploadZone from './components/UploadZone';
import SectionPanel from './components/SectionPanel';
import RewritePanel from './components/RewritePanel';
import InsightsPanel from './components/InsightsPanel';
import CitationPanel from './components/CitationPanel';
import ComparePanel from './components/ComparePanel';
import { api } from './services/api';
import { FileText } from 'lucide-react';

const TITLES = {
  upload: 'Upload', sections: 'Section Summaries',
  rewrite: 'Rewriter', insights: 'Insights',
  cite: 'Citations', compare: 'Compare Models',
};

export default function App() {
  const [tab, setTab] = useState('upload');
  const [paper, setPaper] = useState(null);
  const [providers, setProviders] = useState([]);
  const [provider, setProvider] = useState('groq');
  const [mode, setMode] = useState('single');

  useEffect(() => {
    api.listProviders().then(setProviders).catch(() => {
      setProviders([{ name: 'groq', model: 'mock', configured: false,
                      speed: 0, quality: 0, price_in_per_1k: 0, price_out_per_1k: 0 }]);
    });
  }, []);

  const onIngested = (p) => { setPaper(p); setTab('sections'); };

  return (
    <div className="app">
      <Sidebar active={tab} onChange={setTab} paperLoaded={!!paper} />
      <main className="main">
        <Topbar
          title={TITLES[tab]}
          providers={providers}
          provider={provider} setProvider={setProvider}
          mode={mode} setMode={setMode}
        />
        <div className="content">
          {tab === 'upload' && (
            <div className="col" style={{ maxWidth: 720, margin: '0 auto' }}>
              <UploadZone onIngested={onIngested} />
              {paper && (
                <div className="card">
                  <div className="row" style={{ gap: 10 }}>
                    <FileText size={18} color="var(--color-success)" />
                    <div>
                      <strong>{paper.metadata?.title || 'Untitled paper'}</strong>
                      <div style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>
                        {paper.sections.length} sections detected
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
          {paper && tab === 'sections' && <SectionPanel paper={paper} provider={provider} mode={mode} />}
          {paper && tab === 'rewrite' && <RewritePanel paper={paper} provider={provider} mode={mode} />}
          {paper && tab === 'insights' && <InsightsPanel paper={paper} provider={provider} mode={mode} />}
          {paper && tab === 'cite' && <CitationPanel paper={paper} provider={provider} />}
          {paper && tab === 'compare' && <ComparePanel paper={paper} />}
        </div>
      </main>
    </div>
  );
}
