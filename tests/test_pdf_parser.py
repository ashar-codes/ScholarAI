"""Tests for PDF section splitting (text-only — no PDF binary needed)."""
from backend.services.pdf_parser import split_sections


def test_split_recognises_canonical_headings():
    text = """Abstract
We propose a new method for X.

1. Introduction
The field of X has long suffered from Y.

2. Methodology
We use Z to address the gap.

3. Results
Performance improves by 12%.

4. Conclusion
The technique is promising.
"""
    sections = split_sections(text)
    names = [s.name for s in sections]
    assert "abstract" in names
    assert "introduction" in names
    assert "methodology" in names
    assert "results" in names
    assert "conclusion" in names


def test_split_falls_back_to_body_when_no_headings():
    text = "This is just one big block of text without any clear headings at all."
    sections = split_sections(text)
    assert len(sections) == 1
    assert sections[0].name == "body"


def test_split_preserves_section_text():
    text = """Introduction
Important content goes here.

Methodology
Even more important content.
"""
    sections = split_sections(text)
    intro = next(s for s in sections if s.name == "introduction")
    assert "Important content" in intro.text
