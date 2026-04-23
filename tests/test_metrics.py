"""Tests for the metrics module — pure functions, no network calls."""
import pytest

from backend.services import metrics


def test_flesch_reading_ease_returns_finite_score():
    text = "The quick brown fox jumps over the lazy dog. It then runs away quickly."
    score = metrics.flesch_reading_ease(text)
    assert 0 < score < 120


def test_flesch_handles_empty_input():
    assert metrics.flesch_reading_ease("") == 0.0
    assert metrics.flesch_kincaid_grade("") == 0.0


def test_ngram_overlap_identical_text_is_one():
    text = "Transformer models have revolutionised natural language processing tasks."
    assert metrics.ngram_overlap(text, text) == 1.0


def test_ngram_overlap_completely_different_text_is_zero():
    a = "Transformers use self-attention to model long-range dependencies."
    b = "Birds typically build nests in trees during early spring."
    assert metrics.ngram_overlap(a, b) == 0.0


def test_jaccard_zero_when_disjoint():
    assert metrics.jaccard_similarity("apple banana cherry", "dog elephant frog") == 0.0


def test_coherence_single_sentence_is_one():
    assert metrics.coherence_score("Just one sentence here.") == 1.0


def test_evaluate_rewrite_returns_full_bundle():
    original = (
        "The proposed model attains state-of-the-art results on the GLUE benchmark "
        "and outperforms all prior baselines by a significant margin."
    )
    rewritten = (
        "On GLUE, our model reaches new highs and surpasses every previous baseline "
        "by a large gap."
    )
    bundle = metrics.evaluate_rewrite(original, rewritten)
    expected_keys = {
        "readability_flesch", "grade_level", "ngram_overlap_4",
        "plagiarism_reduction_pct", "jaccard_similarity",
        "coherence", "original_words", "rewritten_words", "compression_ratio",
    }
    assert expected_keys.issubset(bundle)
    assert bundle["plagiarism_reduction_pct"] >= 50.0  # meaningfully different
