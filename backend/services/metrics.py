"""
Quantitative evaluation metrics.

We rely only on lightweight, deterministic measures so the module
runs without external services. The metrics are:

  * Flesch Reading Ease  — readability of the rewritten text.
  * Flesch-Kincaid Grade — schooling level required.
  * N-gram overlap       — proxy for plagiarism similarity.
  * Jaccard similarity   — set-based overlap of content words.
  * Sentence-level cosine — coherence proxy via TF-IDF cosine
                             between adjacent sentences.

Each function is deliberately pure and side-effect free so they
can be unit-tested in isolation (see /tests).
"""
from __future__ import annotations

import math
import re
from collections import Counter

_WORD_RE = re.compile(r"[A-Za-z']+")
_SENT_RE = re.compile(r"(?<=[.!?])\s+(?=[A-Z])")


# ---------------------------------------------------------------------------
# Tokenisation helpers
# ---------------------------------------------------------------------------
def _words(text: str) -> list[str]:
    return _WORD_RE.findall(text.lower())


def _sentences(text: str) -> list[str]:
    return [s.strip() for s in _SENT_RE.split(text.strip()) if s.strip()]


def _syllables(word: str) -> int:
    """Rough syllable estimate — adequate for Flesch metrics."""
    word = word.lower()
    if not word:
        return 0
    vowels = "aeiouy"
    count, prev_vowel = 0, False
    for ch in word:
        is_v = ch in vowels
        if is_v and not prev_vowel:
            count += 1
        prev_vowel = is_v
    if word.endswith("e") and count > 1:
        count -= 1
    return max(count, 1)


# ---------------------------------------------------------------------------
# Public metrics
# ---------------------------------------------------------------------------
def flesch_reading_ease(text: str) -> float:
    words = _words(text)
    sents = _sentences(text)
    if not words or not sents:
        return 0.0
    syl = sum(_syllables(w) for w in words)
    asl = len(words) / len(sents)
    asw = syl / len(words)
    return round(206.835 - 1.015 * asl - 84.6 * asw, 2)


def flesch_kincaid_grade(text: str) -> float:
    words = _words(text)
    sents = _sentences(text)
    if not words or not sents:
        return 0.0
    syl = sum(_syllables(w) for w in words)
    asl = len(words) / len(sents)
    asw = syl / len(words)
    return round(0.39 * asl + 11.8 * asw - 15.59, 2)


def ngram_overlap(original: str, rewritten: str, n: int = 4) -> float:
    """Proxy for plagiarism: % of rewritten n-grams that occur in original."""
    a = _words(original); b = _words(rewritten)
    if len(b) < n:
        return 0.0
    ngrams_a = {tuple(a[i:i + n]) for i in range(len(a) - n + 1)}
    ngrams_b = [tuple(b[i:i + n]) for i in range(len(b) - n + 1)]
    if not ngrams_b:
        return 0.0
    hit = sum(1 for ng in ngrams_b if ng in ngrams_a)
    return round(hit / len(ngrams_b), 4)


def jaccard_similarity(a: str, b: str) -> float:
    sa, sb = set(_words(a)), set(_words(b))
    if not sa or not sb:
        return 0.0
    return round(len(sa & sb) / len(sa | sb), 4)


def coherence_score(text: str) -> float:
    """
    Mean pairwise cosine similarity between adjacent sentence vectors.
    Higher values ⇒ adjacent sentences share more vocabulary,
    suggesting better topical continuity.
    """
    sents = _sentences(text)
    if len(sents) < 2:
        return 1.0
    vectors = [Counter(_words(s)) for s in sents]
    sims = []
    for i in range(len(vectors) - 1):
        sims.append(_cosine(vectors[i], vectors[i + 1]))
    return round(sum(sims) / len(sims), 4)


def _cosine(a: Counter, b: Counter) -> float:
    common = set(a) & set(b)
    num = sum(a[k] * b[k] for k in common)
    da = math.sqrt(sum(v * v for v in a.values()))
    db = math.sqrt(sum(v * v for v in b.values()))
    return num / (da * db) if da and db else 0.0


def evaluate_rewrite(original: str, rewritten: str) -> dict:
    """Convenience aggregator returning the full metric bundle."""
    overlap = ngram_overlap(original, rewritten)
    return {
        "readability_flesch": flesch_reading_ease(rewritten),
        "grade_level": flesch_kincaid_grade(rewritten),
        "ngram_overlap_4": overlap,
        "plagiarism_reduction_pct": round(max(0.0, 1.0 - overlap) * 100, 2),
        "jaccard_similarity": jaccard_similarity(original, rewritten),
        "coherence": coherence_score(rewritten),
        "original_words": len(_words(original)),
        "rewritten_words": len(_words(rewritten)),
        "compression_ratio": round(
            len(_words(rewritten)) / max(len(_words(original)), 1), 3),
    }
