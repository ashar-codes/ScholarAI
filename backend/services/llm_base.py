"""
Provider abstraction layer.

Every concrete LLM client (Groq, OpenAI, Gemini, Anthropic) implements
the same interface so the router can treat them interchangeably. This
is a strict Strategy pattern — adding a new provider requires only a
new subclass and a single registry entry.
"""
from __future__ import annotations

import abc
import json
import re
import time
from dataclasses import dataclass, field
from typing import Any


# ---------------------------------------------------------------------------
# Result container
# ---------------------------------------------------------------------------
@dataclass
class LLMResponse:
    """Normalised response object returned by every provider."""
    text: str
    model: str
    provider: str
    latency_ms: int
    prompt_tokens: int = 0
    completion_tokens: int = 0
    cost_usd: float = 0.0
    raw: Any = field(default=None, repr=False)

    def as_json(self) -> dict:
        """Best-effort JSON parsing — many models wrap JSON in markdown fences."""
        cleaned = re.sub(r"^```(?:json)?\s*|\s*```$", "", self.text.strip(),
                         flags=re.MULTILINE)
        # Some models prepend prose; grab the first {...} or [...] block.
        match = re.search(r"(\{.*\}|\[.*\])", cleaned, flags=re.DOTALL)
        if match:
            cleaned = match.group(1)
        try:
            return json.loads(cleaned)
        except json.JSONDecodeError as exc:
            return {"_parse_error": str(exc), "_raw": self.text}


# ---------------------------------------------------------------------------
# Provider base class
# ---------------------------------------------------------------------------
class BaseLLMProvider(abc.ABC):
    """Abstract base class — concrete providers must implement `_call`."""

    name: str = "base"
    default_model: str = ""
    # Per-1K-token pricing (USD). Approximate; used only for ranking.
    price_in_per_1k: float = 0.0
    price_out_per_1k: float = 0.0
    # Heuristic ranking signals used by Auto Mode.
    speed_score: int = 5     # 1 (slow) – 10 (fast)
    quality_score: int = 5   # 1 (weak) – 10 (strong)

    def __init__(self, api_key: str | None = None,
                 model: str | None = None, **kwargs):
        self.api_key = api_key
        self.model = model or self.default_model
        self.extra = kwargs

    # ---- Public surface -------------------------------------------------
    def generate(self, prompt: str, *, system: str | None = None,
                 temperature: float = 0.2, max_tokens: int = 1500) -> LLMResponse:
        start = time.perf_counter()
        text, usage, raw = self._call(
            prompt=prompt, system=system,
            temperature=temperature, max_tokens=max_tokens,
        )
        elapsed = int((time.perf_counter() - start) * 1000)
        prompt_tok = usage.get("prompt_tokens", 0)
        comp_tok = usage.get("completion_tokens", 0)
        cost = (prompt_tok / 1000 * self.price_in_per_1k
                + comp_tok / 1000 * self.price_out_per_1k)
        return LLMResponse(
            text=text, model=self.model, provider=self.name,
            latency_ms=elapsed, prompt_tokens=prompt_tok,
            completion_tokens=comp_tok, cost_usd=round(cost, 6), raw=raw,
        )

    # ---- Hook for subclasses -------------------------------------------
    @abc.abstractmethod
    def _call(self, *, prompt: str, system: str | None,
              temperature: float, max_tokens: int) -> tuple[str, dict, Any]:
        """Return (text, usage_dict, raw_response)."""
