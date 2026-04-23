"""
HTTP routes for paper analysis.
"""
from __future__ import annotations

import logging

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile

from ..models import (
    AnalysisRequest, AnalysisResponse, CitationRequest,
    IngestResponse, InsightRequest, ProviderInfo, SectionInfo,
)
from ..services import AnalysisService
from ..utils import PaperStore

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api", tags=["analysis"])


# Dependency hooks — provided by main.py via .dependency_overrides.
def get_service() -> AnalysisService:                      # pragma: no cover
    raise RuntimeError("Service dependency not bound")


def get_store() -> PaperStore:                             # pragma: no cover
    raise RuntimeError("Store dependency not bound")


# ---------------------------------------------------------------------------
# Provider catalog
# ---------------------------------------------------------------------------
@router.get("/providers", response_model=list[ProviderInfo])
def list_providers(svc: AnalysisService = Depends(get_service)):
    return svc.router.list_providers()


# ---------------------------------------------------------------------------
# Upload PDF
# ---------------------------------------------------------------------------
@router.post("/ingest", response_model=IngestResponse)
async def ingest_pdf(
    file: UploadFile = File(...),
    svc: AnalysisService = Depends(get_service),
    store: PaperStore = Depends(get_store),
):
    if file.content_type not in {"application/pdf", "application/octet-stream"}:
        raise HTTPException(415, f"Unsupported file type: {file.content_type}")

    payload = await file.read()
    if len(payload) > 25 * 1024 * 1024:
        raise HTTPException(413, "File exceeds 25 MB limit")

    paper = svc.ingest_pdf(payload)
    paper_id = store.put(paper)

    return IngestResponse(
        paper_id=paper_id,
        metadata=paper.metadata,
        sections=[SectionInfo(
            name=s.name, title=s.title,
            word_count=s.word_count,
            preview=s.text[:240] + ("…" if len(s.text) > 240 else ""),
        ) for s in paper.sections],
    )


# ---------------------------------------------------------------------------
# Summarise
# ---------------------------------------------------------------------------
@router.post("/summarize", response_model=AnalysisResponse)
def summarize(
    req: AnalysisRequest,
    svc: AnalysisService = Depends(get_service),
    store: PaperStore = Depends(get_store),
):
    paper = store.get(req.paper_id)
    if paper is None:
        raise HTTPException(404, "Paper not found or session expired")

    section = next((s for s in paper.sections if s.name == req.section), None)
    if section is None:
        raise HTTPException(404, f"Section not found: {req.section}")

    out = svc.summarize_section(section, provider=req.provider, mode=req.mode)
    return AnalysisResponse(payload=out)


# ---------------------------------------------------------------------------
# Rewrite
# ---------------------------------------------------------------------------
@router.post("/rewrite", response_model=AnalysisResponse)
def rewrite(
    req: AnalysisRequest,
    svc: AnalysisService = Depends(get_service),
    store: PaperStore = Depends(get_store),
):
    paper = store.get(req.paper_id)
    if paper is None:
        raise HTTPException(404, "Paper not found or session expired")
    section = next((s for s in paper.sections if s.name == req.section), None)
    if section is None:
        raise HTTPException(404, f"Section not found: {req.section}")
    out = svc.rewrite_section(section, provider=req.provider, mode=req.mode)
    return AnalysisResponse(payload=out)


# ---------------------------------------------------------------------------
# Insights
# ---------------------------------------------------------------------------
@router.post("/insights", response_model=AnalysisResponse)
def insights(
    req: InsightRequest,
    svc: AnalysisService = Depends(get_service),
    store: PaperStore = Depends(get_store),
):
    paper = store.get(req.paper_id)
    if paper is None:
        raise HTTPException(404, "Paper not found or session expired")
    out = svc.extract_insights(paper, provider=req.provider, mode=req.mode)
    return AnalysisResponse(payload=out)


# ---------------------------------------------------------------------------
# Citations
# ---------------------------------------------------------------------------
@router.post("/citations", response_model=AnalysisResponse)
def citations(
    req: CitationRequest,
    svc: AnalysisService = Depends(get_service),
    store: PaperStore = Depends(get_store),
):
    paper = store.get(req.paper_id)
    if paper is None:
        raise HTTPException(404, "Paper not found or session expired")
    out = svc.generate_citation(req.passage, paper, provider=req.provider)
    return AnalysisResponse(payload=out)


# ---------------------------------------------------------------------------
# Health
# ---------------------------------------------------------------------------
@router.get("/health")
def health():
    return {"status": "ok"}
