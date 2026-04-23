"""
Configuration loader.

API keys are read from environment variables. We never log them.
The system runs in a degraded "mock" mode when keys are absent so
that local testing and grading-machine evaluation do not require
real API access.
"""
from __future__ import annotations

import os
from dataclasses import dataclass


@dataclass(frozen=True)
class Settings:
    groq_api_key: str | None
    openai_api_key: str | None
    gemini_api_key: str | None
    anthropic_api_key: str | None
    cors_origins: list[str]
    max_pdf_mb: int

    def as_keymap(self) -> dict[str, str | None]:
        return {
            "groq": self.groq_api_key,
            "openai": self.openai_api_key,
            "gemini": self.gemini_api_key,
            "anthropic": self.anthropic_api_key,
        }


def load_settings() -> Settings:
    return Settings(
        groq_api_key=os.getenv("GROQ_API_KEY"),
        openai_api_key=os.getenv("OPENAI_API_KEY"),
        gemini_api_key=os.getenv("GEMINI_API_KEY"),
        anthropic_api_key=os.getenv("ANTHROPIC_API_KEY"),
        cors_origins=os.getenv("CORS_ORIGINS", "*").split(","),
        max_pdf_mb=int(os.getenv("MAX_PDF_MB", "20")),
    )
