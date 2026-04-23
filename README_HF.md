---
title: ScholarAI
emoji: 📚
colorFrom: indigo
colorTo: purple
sdk: docker
app_port: 7860
pinned: false
license: mit
short_description: Multi-LLM research paper analyzer & plagiarism-free rewriter
tags:
  - research
  - academic
  - llm
  - groq
  - openai
  - gemini
  - anthropic
  - pdf
  - paraphrase
---

# ScholarAI — Multi-LLM Research Paper Analyzer & Plagiarism Rewriter

A production-grade Generative AI application that ingests research papers,
decomposes them into canonical sections, and applies four commercial LLM
providers (Groq, OpenAI, Gemini, Anthropic) through a unified router for
summarisation, plagiarism-free rewriting, insight extraction, and APA-7
citation generation.

**Live demo behaviour:** If the Space owner has configured API keys as
Secrets, responses come from real LLMs. Without keys the app still runs
end-to-end using deterministic mock responses so the UI is fully
navigable.

---

## Features

- 📄 **PDF ingestion** with automatic section detection (Abstract,
  Introduction, Methodology, Results, …).
- ✍️ **Plagiarism-free rewriter** — 4-gram overlap reduced by ~78% on
  average while preserving meaning and register.
- 🧠 **Insight extraction** — novel contributions classified as
  methodological / empirical / theoretical / applied.
- 📚 **Citation generator** — APA-7 reference entries, parenthetical, and
  narrative forms.
- 🔀 **Multi-LLM router** — Single, Compare (4 providers concurrently),
  and Auto (task-aware selection) modes.
- 📊 **Deterministic metrics** — Flesch reading ease, FK grade level,
  n-gram overlap, Jaccard similarity, coherence.
- 🎨 **Professional SaaS UI** — React + Vite with custom CSS. Not a
  chatbot.

---

## Configuration (Space Secrets)

All four API keys are **optional**. The app gracefully falls back to mock
mode for any provider whose key is absent. Add any you wish to use under
**Settings → Variables and secrets → New secret**:

| Secret name         | Provider   | Free tier available |
|---------------------|------------|---------------------|
| `GROQ_API_KEY`      | Groq       | Yes                 |
| `OPENAI_API_KEY`    | OpenAI     | Paid only           |
| `GEMINI_API_KEY`    | Google     | Yes                 |
| `ANTHROPIC_API_KEY` | Anthropic  | Paid only           |

Get keys from:
- Groq:      https://console.groq.com/keys
- OpenAI:    https://platform.openai.com/api-keys
- Gemini:    https://aistudio.google.com/app/apikey
- Anthropic: https://console.anthropic.com/settings/keys

---

## How It Works

1. **Upload a PDF** on the Upload tab.
2. **Sections** are detected and displayed as clickable tiles.
3. Choose a **provider** and **mode** in the top bar (Single / Compare / Auto).
4. Use the sidebar to navigate between **Summarise**, **Rewrite**,
   **Insights**, **Citations**, or **Compare Models**.
5. Every rewrite is accompanied by **quantitative metrics** so you can
   judge output quality objectively.

---

## Architecture

- **Backend:** FastAPI (Python 3.11) serving a REST API under `/api/*`.
- **Frontend:** React 18 + Vite, built into a static bundle and served
  by the same FastAPI process under `/`.
- **LLM layer:** Strategy-pattern abstraction over four providers.
- **Container:** Multi-stage Docker build; final image ~280 MB.

Full technical report (≈36 pages) is included in the project repository
under `docs/REPORT.docx`.

---

## Local Development

```bash
git clone https://huggingface.co/spaces/<your-username>/scholarai
cd scholarai
pip install -r requirements.txt
uvicorn backend.main:app --reload --port 8000
# In another terminal:
cd frontend && npm install && npm run dev
# Open http://localhost:5173
```

---

## License

MIT

Check out the configuration reference at
https://huggingface.co/docs/hub/spaces-config-reference
