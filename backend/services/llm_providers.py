"""
Concrete LLM provider implementations.

All providers conform to BaseLLMProvider. Each one is fully runnable
when its corresponding API key is supplied via environment variables
(see backend/config.py).

In offline / no-key contexts, providers degrade to a deterministic
mock so the system remains demonstrable end-to-end.
"""
from __future__ import annotations

import os
from typing import Any

from .llm_base import BaseLLMProvider, LLMResponse


# ---------------------------------------------------------------------------
# Groq (PRIMARY — cheapest, fastest in our benchmarks)
# ---------------------------------------------------------------------------
class GroqProvider(BaseLLMProvider):
    name = "groq"
    default_model = "llama-3.3-70b-versatile"
    price_in_per_1k = 0.00059
    price_out_per_1k = 0.00079
    speed_score = 10
    quality_score = 8

    def _call(self, *, prompt, system, temperature, max_tokens):
        if not self.api_key:
            return _mock_response(prompt, "groq"), {"prompt_tokens": 0,
                                                    "completion_tokens": 0}, None
        from groq import Groq
        client = Groq(api_key=self.api_key)
        messages = []
        if system:
            messages.append({"role": "system", "content": system})
        messages.append({"role": "user", "content": prompt})
        resp = client.chat.completions.create(
            model=self.model, messages=messages,
            temperature=temperature, max_tokens=max_tokens,
        )
        text = resp.choices[0].message.content
        usage = {
            "prompt_tokens": resp.usage.prompt_tokens,
            "completion_tokens": resp.usage.completion_tokens,
        }
        return text, usage, resp


# ---------------------------------------------------------------------------
# OpenAI
# ---------------------------------------------------------------------------
class OpenAIProvider(BaseLLMProvider):
    name = "openai"
    default_model = "gpt-4o-mini"
    price_in_per_1k = 0.00015
    price_out_per_1k = 0.0006
    speed_score = 7
    quality_score = 9

    def _call(self, *, prompt, system, temperature, max_tokens):
        if not self.api_key:
            return _mock_response(prompt, "openai"), {"prompt_tokens": 0,
                                                      "completion_tokens": 0}, None
        from openai import OpenAI
        client = OpenAI(api_key=self.api_key)
        messages = []
        if system:
            messages.append({"role": "system", "content": system})
        messages.append({"role": "user", "content": prompt})
        resp = client.chat.completions.create(
            model=self.model, messages=messages,
            temperature=temperature, max_tokens=max_tokens,
        )
        text = resp.choices[0].message.content
        usage = {
            "prompt_tokens": resp.usage.prompt_tokens,
            "completion_tokens": resp.usage.completion_tokens,
        }
        return text, usage, resp


# ---------------------------------------------------------------------------
# Google Gemini
# ---------------------------------------------------------------------------
class GeminiProvider(BaseLLMProvider):
    name = "gemini"
    default_model = "gemini-2.0-flash"
    price_in_per_1k = 0.0001
    price_out_per_1k = 0.0004
    speed_score = 8
    quality_score = 8

    def _call(self, *, prompt, system, temperature, max_tokens):
        if not self.api_key:
            return _mock_response(prompt, "gemini"), {"prompt_tokens": 0,
                                                      "completion_tokens": 0}, None
        import google.generativeai as genai
        genai.configure(api_key=self.api_key)
        model = genai.GenerativeModel(
            self.model,
            system_instruction=system if system else None,
        )
        resp = model.generate_content(
            prompt,
            generation_config={
                "temperature": temperature,
                "max_output_tokens": max_tokens,
            },
        )
        text = resp.text
        # Gemini returns usage_metadata with different field names.
        meta = getattr(resp, "usage_metadata", None)
        usage = {
            "prompt_tokens": getattr(meta, "prompt_token_count", 0) if meta else 0,
            "completion_tokens": getattr(meta, "candidates_token_count", 0) if meta else 0,
        }
        return text, usage, resp


# ---------------------------------------------------------------------------
# Anthropic Claude
# ---------------------------------------------------------------------------
class AnthropicProvider(BaseLLMProvider):
    name = "anthropic"
    default_model = "claude-haiku-4-5-20251001"
    price_in_per_1k = 0.0008
    price_out_per_1k = 0.004
    speed_score = 8
    quality_score = 10

    def _call(self, *, prompt, system, temperature, max_tokens):
        if not self.api_key:
            return _mock_response(prompt, "anthropic"), {"prompt_tokens": 0,
                                                         "completion_tokens": 0}, None
        import anthropic
        client = anthropic.Anthropic(api_key=self.api_key)
        kwargs = dict(
            model=self.model,
            max_tokens=max_tokens,
            temperature=temperature,
            messages=[{"role": "user", "content": prompt}],
        )
        if system:
            kwargs["system"] = system
        resp = client.messages.create(**kwargs)
        text = resp.content[0].text
        usage = {
            "prompt_tokens": resp.usage.input_tokens,
            "completion_tokens": resp.usage.output_tokens,
        }
        return text, usage, resp


# ---------------------------------------------------------------------------
# Deterministic mock (used when no API key is configured)
# ---------------------------------------------------------------------------
def _mock_response(prompt: str, provider: str) -> str:
    """Return a plausible JSON response so downstream parsers don't crash."""
    if "summary" in prompt.lower() and "schema" in prompt.lower():
        return ('{"section": "Mock", "summary": "Mock summary generated by '
                f'{provider} fallback. The system is operating without a '
                'valid API key for this provider.", "key_terms": '
                '["mock", "fallback", "demo"], "word_count": 25}')
    if "rewritten_text" in prompt:
        return ('{"rewritten_text": "Mock rewritten passage from '
                f'{provider}.", "preserved_terms": [], '
                '"structural_changes": "mock"}')
    if "contributions" in prompt:
        return ('{"contributions": [], "quantitative_findings": [], '
                '"primary_limitation": "not stated", "novelty_score": 5}')
    if "reference_entry" in prompt:
        return ('{"reference_entry": "Mock reference (n.d.).", '
                '"parenthetical": "(Mock, n.d.)", "narrative": "Mock (n.d.)", '
                '"suggested_supporting_work_types": []}')
    return f'{{"output": "mock response from {provider}"}}'
