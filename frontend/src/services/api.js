// Thin fetch wrapper. All requests go through /api which is proxied
// to the FastAPI backend in dev and served from the same origin in prod.

const BASE = '/api';

async function request(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, options);
  if (!res.ok) {
    const detail = await res.text().catch(() => res.statusText);
    throw new Error(`${res.status}: ${detail}`);
  }
  return res.json();
}

export const api = {
  listProviders: () => request('/providers'),

  ingest: (file) => {
    const fd = new FormData();
    fd.append('file', file);
    return request('/ingest', { method: 'POST', body: fd });
  },

  summarize: (paperId, section, provider, mode) =>
    request('/summarize', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ paper_id: paperId, section, provider, mode }),
    }),

  rewrite: (paperId, section, provider, mode) =>
    request('/rewrite', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ paper_id: paperId, section, provider, mode }),
    }),

  insights: (paperId, provider, mode) =>
    request('/insights', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ paper_id: paperId, provider, mode }),
    }),

  citation: (paperId, passage, provider) =>
    request('/citations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ paper_id: paperId, passage, provider }),
    }),
};
