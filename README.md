# ScholarAI — Multi-LLM Research Paper Analyzer & Plagiarism Rewriter

> A production-grade Generative AI application that analyzes research papers,
> generates structured summaries, rewrites content in plagiarism-free academic
> language, and supports multiple LLM providers (Groq, OpenAI, Gemini, Anthropic)
> for comparative analysis.

![Architecture](./docs/architecture.png) <!-- INSERT FIGURE: Architecture diagram -->

---

## Features

| Capability | Description |
|---|---|
| **PDF ingestion** | Upload research papers; sections (Abstract, Introduction, Methodology, …) are auto-detected. |
| **Structured summarisation** | Per-section academic summaries with key-term extraction. |
| **Plagiarism-free rewriting** | N-gram overlap typically reduced from 100% to ≤25% while preserving meaning. |
| **Insight extraction** | Identifies novel contributions classified as methodological / empirical / theoretical / applied. |
| **Citation generation** | APA 7 reference entries, parenthetical, and narrative forms. |
| **Multi-LLM router** | Single, **Compare** (4 providers concurrently), and **Auto** (task-aware selection) modes. |
| **Quantitative metrics** | Flesch reading ease, FK grade level, 4-gram overlap, Jaccard similarity, adjacent-sentence coherence. |
| **Professional SaaS UI** | React + Vite + custom CSS — explicitly *not* a chatbot. |

---

## Architecture

```
┌──────────────────────────────────────────────────────────────────┐
│                      React Frontend (Vite)                       │
│   Sidebar nav · Upload · Sections · Rewriter · Insights · Cite   │
└──────────────────────────┬───────────────────────────────────────┘
                           │ REST/JSON
┌──────────────────────────▼───────────────────────────────────────┐
│                    FastAPI Backend (Python)                      │
│  ┌──────────────┐  ┌──────────────┐  ┌────────────────────────┐  │
│  │  Routers     │→ │  Analysis    │→ │  Model Router          │  │
│  │  /api/*      │  │  Service     │  │  single / compare/auto │  │
│  └──────────────┘  └──────┬───────┘  └──────────┬─────────────┘  │
│                           │                     │                │
│                  ┌────────▼─────────┐  ┌────────▼─────────────┐  │
│                  │  PDF Parser      │  │  LLM Providers       │  │
│                  │  + Sectioniser   │  │  Groq · OpenAI       │  │
│                  │                  │  │  Gemini · Anthropic  │  │
│                  └──────────────────┘  └──────────────────────┘  │
│                  ┌──────────────────┐  ┌──────────────────────┐  │
│                  │  Metrics         │  │  Prompt Library      │  │
│                  │  (deterministic) │  │  6 task templates    │  │
│                  └──────────────────┘  └──────────────────────┘  │
└──────────────────────────────────────────────────────────────────┘
```

Detailed walkthrough lives in [`docs/REPORT.docx`](docs/REPORT.docx).

---

## Project Layout

```
scholarai/
├── backend/
│   ├── main.py                    # FastAPI entrypoint
│   ├── config.py                  # env-var settings
│   ├── routers/analysis.py        # REST endpoints
│   ├── services/
│   │   ├── pdf_parser.py          # PyPDF + section regex
│   │   ├── llm_base.py            # provider abstraction
│   │   ├── llm_providers.py       # Groq/OpenAI/Gemini/Anthropic
│   │   ├── model_router.py        # single / compare / auto
│   │   ├── analysis_service.py    # orchestrator
│   │   └── metrics.py             # readability / overlap / coherence
│   ├── prompts/templates.py       # 6 engineered prompts
│   ├── models/schemas.py          # Pydantic
│   └── utils/store.py             # in-memory paper cache
├── frontend/
│   ├── package.json
│   ├── vite.config.js
│   ├── index.html
│   └── src/
│       ├── App.jsx
│       ├── main.jsx
│       ├── components/            # 7 UI components
│       ├── services/api.js
│       └── styles/global.css
├── tests/                         # pytest suite
├── docs/REPORT.docx               # academic report (≈25 pages)
├── Dockerfile                     # multi-stage HF-Spaces build
├── requirements.txt
├── .env.example
└── README.md
```

---

## Quick Start

### Local development

```bash
# 1. Clone & install backend
git clone <repo>
cd scholarai
pip install -r requirements.txt

# 2. Configure API keys (all optional — falls back to mock mode)
cp .env.example .env
# edit .env

# 3. Run backend
uvicorn backend.main:app --reload --port 8000

# 4. Run frontend (separate terminal)
cd frontend
npm install
npm run dev          # opens http://localhost:5173
```

### Production build (single container)

```bash
docker build -t scholarai .
docker run -p 7860:7860 \
  -e GROQ_API_KEY=$GROQ_API_KEY \
  -e OPENAI_API_KEY=$OPENAI_API_KEY \
  -e GEMINI_API_KEY=$GEMINI_API_KEY \
  -e ANTHROPIC_API_KEY=$ANTHROPIC_API_KEY \
  scholarai
# Open http://localhost:7860
```

The Dockerfile builds the React bundle, copies it to `/app/static`, and FastAPI
serves it from `/`. API endpoints live under `/api/*`.

---

## Hugging Face Spaces Deployment

Hugging Face Spaces supports Docker-based Spaces natively. Steps:

1. Create a new Space on https://huggingface.co/spaces, select **Docker** as the SDK.
2. Push this repository to the Space's git remote.
3. Add your API keys as **Repository Secrets** (Settings → Variables and secrets):
   - `GROQ_API_KEY` (required for the primary provider)
   - `OPENAI_API_KEY`, `GEMINI_API_KEY`, `ANTHROPIC_API_KEY` (optional)
4. The Space will auto-build using `Dockerfile`. The container exposes port `7860`,
   which is HF's default; no extra config is needed.
5. Once the build succeeds (≈3 min), the UI is reachable at
   `https://huggingface.co/spaces/<user>/scholarai`.

> **Note:** Gradio is intentionally not used. The React UI is served as static
> files from FastAPI, so the same artefact runs locally and on HF Spaces.

---

## API Reference

| Method | Endpoint | Purpose |
|---|---|---|
| `GET`  | `/api/providers` | List configured LLM providers and their pricing/scores. |
| `POST` | `/api/ingest` | Upload PDF (`multipart/form-data`); returns `paper_id` + section list. |
| `POST` | `/api/summarize` | Body: `{paper_id, section, provider, mode}`. Returns structured summary. |
| `POST` | `/api/rewrite` | Same body. Returns rewritten passage + metrics. |
| `POST` | `/api/insights` | Body: `{paper_id, provider, mode}`. Returns contributions + findings. |
| `POST` | `/api/citations` | Body: `{paper_id, passage, provider}`. Returns APA reference. |
| `GET`  | `/api/health` | Liveness probe. |

All POST endpoints accept `mode ∈ {single, compare, auto}`. In `compare` mode
the response contains a `results` map keyed by provider name.

---

## Testing

```bash
pytest tests/ -v
```

The test suite covers:
- Metrics determinism (readability, n-gram overlap, coherence).
- PDF section splitter heuristics.
- Model router auto-selection logic.
- Mock-provider fallbacks (so CI runs without API keys).

---

## License

MIT. See `LICENSE`.
