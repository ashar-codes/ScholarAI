"""Tests for the model router — uses mock providers (no API keys)."""
from backend.services.model_router import ModelRouter


def test_router_initialises_all_providers_without_keys():
    router = ModelRouter(api_keys={})
    names = {p["name"] for p in router.list_providers()}
    assert names == {"groq", "openai", "gemini", "anthropic"}
    # All should be marked as not configured.
    assert all(p["configured"] is False for p in router.list_providers())


def test_router_marks_configured_providers():
    router = ModelRouter(api_keys={"groq": "fake-key"})
    cfg = {p["name"]: p["configured"] for p in router.list_providers()}
    assert cfg["groq"] is True
    assert cfg["openai"] is False


def test_auto_pick_falls_back_when_no_keys():
    router = ModelRouter(api_keys={})
    # Should return *some* provider rather than raising.
    pick = router._auto_pick("summarize")
    assert pick in {"groq", "openai", "gemini", "anthropic"}


def test_auto_pick_prefers_quality_for_rewrite():
    # All four configured — for rewrite (quality-weighted) Anthropic
    # should win because it has the highest quality_score (10).
    router = ModelRouter(api_keys={
        "groq": "k", "openai": "k", "gemini": "k", "anthropic": "k",
    })
    assert router._auto_pick("rewrite") == "anthropic"


def test_auto_pick_prefers_speed_for_classify():
    # classify is latency-bound (0.7 speed weight) — Groq has speed=10.
    router = ModelRouter(api_keys={
        "groq": "k", "openai": "k", "gemini": "k", "anthropic": "k",
    })
    assert router._auto_pick("classify") == "groq"


def test_single_call_returns_response_object():
    router = ModelRouter(api_keys={})
    r = router.call("groq", "Test prompt with summary and schema keywords")
    assert r.provider == "groq"
    assert r.latency_ms >= 0
    # Mock response is JSON-parseable for known prompt shapes.
    assert isinstance(r.as_json(), dict)


def test_compare_returns_one_entry_per_provider():
    router = ModelRouter(api_keys={})
    out = router.compare(["groq", "openai"], "summary schema test prompt")
    assert set(out) == {"groq", "openai"}
