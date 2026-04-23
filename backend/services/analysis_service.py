"""
AnalysisService — high-level orchestrator.

Sits between the FastAPI routers and the lower-level services
(PDF parser, prompts, model router, metrics). Every request that
arrives at the API ultimately fans out through one of the methods
on this class.
"""
from __future__ import annotations

import logging

from ..prompts import get_prompt
from .metrics import evaluate_rewrite
from .model_router import ModelRouter
from .pdf_parser import ParsedPaper, PaperSection, parse_paper

logger = logging.getLogger(__name__)


# Sections we deem worth summarizing / rewriting (ignore tiny ones).
_PRIORITY_SECTIONS = {
    "abstract", "introduction", "related_work", "methodology",
    "experiments", "results", "discussion", "conclusion",
}


class AnalysisService:
    def __init__(self, router: ModelRouter):
        self.router = router

    # ---------------------------------------------------------------
    # PDF ingestion
    # ---------------------------------------------------------------
    def ingest_pdf(self, pdf_bytes: bytes) -> ParsedPaper:
        return parse_paper(pdf_bytes)

    # ---------------------------------------------------------------
    # Per-section summarisation
    # ---------------------------------------------------------------
    def summarize_section(self, section: PaperSection, *,
                          provider: str, mode: str = "single") -> dict:
        # Cap section length so very long methodology blocks don't
        # blow the context window. We trim to ~6,000 chars (~1.5K tok).
        text = section.text[:6000]
        prompt = get_prompt("summarize", section_name=section.name,
                            section_text=text)

        if mode == "compare":
            results = self.router.compare(
                ["groq", "openai", "gemini", "anthropic"], prompt,
                temperature=0.2, max_tokens=600,
            )
            return {
                "section": section.name,
                "mode": "compare",
                "results": {n: r.as_json() | {"_meta": _meta(r)}
                            for n, r in results.items()},
            }
        if mode == "auto":
            r = self.router.auto("summarize", prompt,
                                 temperature=0.2, max_tokens=600)
        else:
            r = self.router.call(provider, prompt,
                                 temperature=0.2, max_tokens=600)
        return {
            "section": section.name,
            "mode": mode,
            "provider": r.provider,
            "result": r.as_json(),
            "_meta": _meta(r),
        }

    # ---------------------------------------------------------------
    # Rewriting (plagiarism reduction)
    # ---------------------------------------------------------------
    def rewrite_section(self, section: PaperSection, *,
                        provider: str, mode: str = "single") -> dict:
        text = section.text[:6000]
        prompt = get_prompt("rewrite", original_text=text)

        if mode == "compare":
            results = self.router.compare(
                ["groq", "openai", "gemini", "anthropic"], prompt,
                temperature=0.4, max_tokens=900,
            )
            packaged = {}
            for name, r in results.items():
                parsed = r.as_json()
                rewritten = parsed.get("rewritten_text", "")
                packaged[name] = {
                    "rewritten": rewritten,
                    "metrics": evaluate_rewrite(text, rewritten),
                    "_meta": _meta(r),
                }
            return {"section": section.name, "mode": "compare",
                    "original": text, "results": packaged}

        if mode == "auto":
            r = self.router.auto("rewrite", prompt,
                                 temperature=0.4, max_tokens=900)
        else:
            r = self.router.call(provider, prompt,
                                 temperature=0.4, max_tokens=900)
        parsed = r.as_json()
        rewritten = parsed.get("rewritten_text", "")
        return {
            "section": section.name,
            "mode": mode,
            "provider": r.provider,
            "original": text,
            "rewritten": rewritten,
            "preserved_terms": parsed.get("preserved_terms", []),
            "metrics": evaluate_rewrite(text, rewritten),
            "_meta": _meta(r),
        }

    # ---------------------------------------------------------------
    # Insight extraction
    # ---------------------------------------------------------------
    def extract_insights(self, paper: ParsedPaper, *,
                         provider: str, mode: str = "single") -> dict:
        # Concatenate the high-signal sections only.
        chunks = [s.text for s in paper.sections
                  if s.name in _PRIORITY_SECTIONS]
        joined = "\n\n".join(chunks)[:12000]
        prompt = get_prompt("insight", paper_text=joined)

        if mode == "auto":
            r = self.router.auto("insight", prompt,
                                 temperature=0.3, max_tokens=900)
        else:
            r = self.router.call(provider, prompt,
                                 temperature=0.3, max_tokens=900)
        return {"provider": r.provider, "result": r.as_json(),
                "_meta": _meta(r)}

    # ---------------------------------------------------------------
    # Citation generation
    # ---------------------------------------------------------------
    def generate_citation(self, passage: str, paper: ParsedPaper, *,
                          provider: str = "groq") -> dict:
        meta = paper.metadata
        prompt = get_prompt(
            "citation",
            passage=passage[:1500],
            title=meta.get("title") or "Unknown",
            authors=meta.get("author") or "Unknown",
            year="n.d.", venue="Unknown", doi="Unknown",
        )
        r = self.router.call(provider, prompt,
                             temperature=0.1, max_tokens=400)
        return {"provider": r.provider, "result": r.as_json(),
                "_meta": _meta(r)}


def _meta(response) -> dict:
    return {
        "provider": response.provider, "model": response.model,
        "latency_ms": response.latency_ms,
        "prompt_tokens": response.prompt_tokens,
        "completion_tokens": response.completion_tokens,
        "cost_usd": response.cost_usd,
    }
