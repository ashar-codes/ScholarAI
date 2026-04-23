"""
Pydantic request / response schemas exposed via the FastAPI surface.
"""
from __future__ import annotations

from typing import Any, Literal

from pydantic import BaseModel, Field


# ---------------------------------------------------------------------------
# Shared
# ---------------------------------------------------------------------------
class CallMeta(BaseModel):
    provider: str
    model: str
    latency_ms: int
    prompt_tokens: int = 0
    completion_tokens: int = 0
    cost_usd: float = 0.0


# ---------------------------------------------------------------------------
# Provider catalog
# ---------------------------------------------------------------------------
class ProviderInfo(BaseModel):
    name: str
    model: str
    speed: int
    quality: int
    price_in_per_1k: float
    price_out_per_1k: float
    configured: bool


# ---------------------------------------------------------------------------
# PDF ingest
# ---------------------------------------------------------------------------
class SectionInfo(BaseModel):
    name: str
    title: str
    word_count: int
    preview: str


class IngestResponse(BaseModel):
    paper_id: str
    metadata: dict
    sections: list[SectionInfo]


# ---------------------------------------------------------------------------
# Analysis requests
# ---------------------------------------------------------------------------
ProviderName = Literal["groq", "openai", "gemini", "anthropic"]
ExecMode = Literal["single", "compare", "auto"]


class AnalysisRequest(BaseModel):
    paper_id: str
    section: str = Field(..., description="Canonical section name")
    provider: ProviderName = "groq"
    mode: ExecMode = "single"


class InsightRequest(BaseModel):
    paper_id: str
    provider: ProviderName = "groq"
    mode: ExecMode = "single"


class CitationRequest(BaseModel):
    paper_id: str
    passage: str
    provider: ProviderName = "groq"


# ---------------------------------------------------------------------------
# Generic envelope
# ---------------------------------------------------------------------------
class AnalysisResponse(BaseModel):
    ok: bool = True
    payload: dict[str, Any]
