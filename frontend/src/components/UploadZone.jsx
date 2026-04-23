import { useRef, useState } from 'react';
import { UploadCloud, FileCheck2 } from 'lucide-react';
import { api } from '../services/api';

export default function UploadZone({ onIngested }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef(null);

  const upload = async (file) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      setError('Only PDF files are supported.');
      return;
    }
    setBusy(true); setError(null);
    try {
      const res = await api.ingest(file);
      onIngested(res);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="card">
      <h2>Upload a Research Paper</h2>
      <div
        className={`upload-zone ${dragging ? 'dragging' : ''}`}
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault(); setDragging(false);
          upload(e.dataTransfer.files?.[0]);
        }}
      >
        <div className="icon-box">
          {busy ? <div className="spinner" /> : <UploadCloud size={24} />}
        </div>
        <h3>{busy ? 'Parsing PDF…' : 'Drop your PDF here, or click to browse'}</h3>
        <p>Up to 25 MB · processed entirely in-memory</p>
        <input
          ref={inputRef}
          type="file"
          accept="application/pdf"
          style={{ display: 'none' }}
          onChange={(e) => upload(e.target.files?.[0])}
        />
      </div>
      {error && (
        <div style={{ marginTop: 12 }} className="badge badge-danger">{error}</div>
      )}
      <div style={{ marginTop: 16, fontSize: 12, color: 'var(--color-text-muted)' }}>
        <strong>What happens next:</strong> sections are extracted automatically (Abstract,
        Introduction, Methodology, Results, etc.). Choose a section from the Sections tab
        to summarise, rewrite, or extract insights.
      </div>
    </div>
  );
}
