"""
ModelRouter
===========
Central dispatcher that hides provider differences from the rest of
the application. It supports three execution modes:

  * SINGLE   — call one chosen provider.
  * COMPARE  — call several providers in parallel and return all
               outputs side-by-side.
  * AUTO     — pick the best provider for the task using a small
               rule-based scorer (speed, cost, quality weights).

The router is fully synchronous on the public surface but uses a
thread pool internally for COMPARE mode so the wall-clock time is
bounded by the slowest provider, not their sum.
"""
from __future__ import annotations

import logging
from concurrent.futures import ThreadPoolExecutor, as_completed
from typing import Iterable

from .llm_base import BaseLLMProvider, LLMResponse
from .llm_providers import (
    AnthropicProvider, GeminiProvider, GroqProvider, OpenAIProvider,
)

logger = logging.getLogger(__name__)


# ---------------------------------------------------------------------------
# Provider registry
# ---------------------------------------------------------------------------
PROVIDER_REGISTRY: dict[str, type[BaseLLMProvider]] = {
    "groq": GroqProvider,
    "openai": OpenAIProvider,
    "gemini": GeminiProvider,
    "anthropic": AnthropicProvider,
}


# ---------------------------------------------------------------------------
# Task → preferred provider hints (drives Auto Mode)
# ---------------------------------------------------------------------------
TASK_PROFILE = {
    # task_name : (speed_w, cost_w, quality_w)
    "summarize": (0.4, 0.3, 0.3),  # fast iteration, cost matters
    "rewrite":   (0.2, 0.2, 0.6),  # quality dominates
    "insight":   (0.2, 0.2, 0.6),  # quality dominates
    "citation":  (0.5, 0.3, 0.2),  # short, fast
    "classify":  (0.7, 0.2, 0.1),  # tiny calls, latency-bound
    "judge":     (0.1, 0.1, 0.8),  # quality dominates
}


class ModelRouter:
    """Router that owns the registry of available providers."""

    def __init__(self, api_keys: dict[str, str | None]):
        self.providers: dict[str, BaseLLMProvider] = {}
        for key, cls in PROVIDER_REGISTRY.items():
            self.providers[key] = cls(api_key=api_keys.get(key))
        logger.info("ModelRouter initialised with providers: %s",
                    list(self.providers))

    # ---- Discovery -----------------------------------------------------
    def list_providers(self) -> list[dict]:
        out = []
        for name, p in self.providers.items():
            out.append({
                "name": name,
                "model": p.model,
                "speed": p.speed_score,
                "quality": p.quality_score,
                "price_in_per_1k": p.price_in_per_1k,
                "price_out_per_1k": p.price_out_per_1k,
                "configured": bool(p.api_key),
            })
        return out

    # ---- Single-call ----------------------------------------------------
    def call(self, provider: str, prompt: str, **kw) -> LLMResponse:
        if provider not in self.providers:
            raise ValueError(f"Unknown provider: {provider}")
        return self.providers[provider].generate(prompt, **kw)

    # ---- Compare mode ---------------------------------------------------
    def compare(self, providers: Iterable[str], prompt: str,
                **kw) -> dict[str, LLMResponse]:
        """Run the same prompt against several providers concurrently."""
        names = list(providers)
        results: dict[str, LLMResponse] = {}
        with ThreadPoolExecutor(max_workers=len(names) or 1) as pool:
            futures = {
                pool.submit(self.call, n, prompt, **kw): n for n in names
            }
            for fut in as_completed(futures):
                n = futures[fut]
                try:
                    results[n] = fut.result()
                except Exception as exc:               # noqa: BLE001
                    logger.exception("Provider %s failed", n)
                    results[n] = LLMResponse(
                        text=f'{{"error": "{exc}"}}',
                        model="error", provider=n, latency_ms=0,
                    )
        return results

    # ---- Auto mode ------------------------------------------------------
    def auto(self, task: str, prompt: str, **kw) -> LLMResponse:
        """Pick the best provider for `task` then call it."""
        best = self._auto_pick(task)
        logger.info("Auto-mode selected %s for task=%s", best, task)
        return self.call(best, prompt, **kw)

    def _auto_pick(self, task: str) -> str:
        weights = TASK_PROFILE.get(task, (0.33, 0.33, 0.34))
        ws, wc, wq = weights
        best_name, best_score = None, -1.0
        for name, p in self.providers.items():
            if not p.api_key:
                continue                       # skip unconfigured providers
            # Normalise cost: lower price → higher score (inverse).
            cost_signal = 1.0 / (p.price_in_per_1k + p.price_out_per_1k + 1e-6)
            cost_norm = min(cost_signal / 5000.0, 1.0)
            score = (ws * (p.speed_score / 10.0)
                     + wc * cost_norm
                     + wq * (p.quality_score / 10.0))
            if score > best_score:
                best_name, best_score = name, score
        if best_name is None:
            # Fall back to Groq (it has a mock if no key)
            best_name = "groq"
        return best_name
