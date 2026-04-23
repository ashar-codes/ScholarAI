"""
ScholarAI — FastAPI entrypoint.

Run locally:
    uvicorn backend.main:app --reload --port 8000

Or via the Hugging Face Space launcher (see Dockerfile).
"""
from __future__ import annotations

import logging
import pathlib

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from .config import load_settings
from .routers import analysis as analysis_router
from .services import AnalysisService, ModelRouter
from .utils import PaperStore

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)s %(name)s | %(message)s",
)


def create_app() -> FastAPI:
    settings = load_settings()
    app = FastAPI(
        title="ScholarAI",
        description="Multi-LLM Research Paper Analyzer & Plagiarism Rewriter",
        version="1.0.0",
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # ---- Singletons ----
    router = ModelRouter(api_keys=settings.as_keymap())
    service = AnalysisService(router)
    store = PaperStore(ttl_seconds=3600)

    # ---- Dependency injection ----
    app.dependency_overrides[analysis_router.get_service] = lambda: service
    app.dependency_overrides[analysis_router.get_store] = lambda: store

    app.include_router(analysis_router.router)

    # ---- Static frontend (built React lives in ./static) ----
    static_dir = pathlib.Path(__file__).resolve().parent.parent / "static"
    if static_dir.exists():
        app.mount("/", StaticFiles(directory=static_dir, html=True),
                  name="static")

    return app


app = create_app()
