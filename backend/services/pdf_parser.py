"""
PDF parsing & section segmentation.

We do this in two passes:
  1. Raw text extraction with `pypdf` (fast, no OCR).
  2. Heading-based segmentation with regex heuristics; falls back
     to a sliding-window LLM classifier if regex finds <3 sections.
"""
from __future__ import annotations

import io
import logging
import re
from dataclasses import dataclass

logger = logging.getLogger(__name__)


CANONICAL_SECTIONS = [
    "abstract", "introduction", "related_work", "background",
    "methodology", "method", "approach", "system", "experiments",
    "results", "evaluation", "discussion", "conclusion", "references",
]

# Common heading patterns in academic PDFs.
# Anchored at line start, allowing 1-2 leading numbers / Roman numerals.
SECTION_HEADING_RE = re.compile(
    r"^\s*(?:\d+\.?|\b[IVX]+\.?)?\s*"
    r"(abstract|introduction|background|related\s+work|methodology|"
    r"method(?:s|ology)?|approach|proposed\s+system|experimental\s+setup|"
    r"experiments?|results|evaluation|discussion|conclusion[s]?|"
    r"references|bibliography|acknowledg(?:e?ments?)?)\s*:?\s*$",
    re.IGNORECASE | re.MULTILINE,
)


@dataclass
class PaperSection:
    name: str          # canonical lower-case key
    title: str         # original heading text
    text: str
    word_count: int


@dataclass
class ParsedPaper:
    metadata: dict
    full_text: str
    sections: list[PaperSection]


def extract_text(pdf_bytes: bytes) -> tuple[str, dict]:
    """Extract raw text + metadata from a PDF byte stream."""
    from pypdf import PdfReader
    reader = PdfReader(io.BytesIO(pdf_bytes))
    pages = []
    for page in reader.pages:
        try:
            pages.append(page.extract_text() or "")
        except Exception as exc:                      # noqa: BLE001
            logger.warning("Page extraction failed: %s", exc)
            pages.append("")
    full = "\n".join(pages)
    meta = {
        "title": (reader.metadata.title if reader.metadata else None) or "",
        "author": (reader.metadata.author if reader.metadata else None) or "",
        "page_count": len(reader.pages),
    }
    return full, meta


def split_sections(text: str) -> list[PaperSection]:
    """Split a paper into canonical sections using heading regex."""
    matches = list(SECTION_HEADING_RE.finditer(text))
    sections: list[PaperSection] = []
    if len(matches) < 2:
        # No reliable headings → return the whole document as a single
        # 'body' section so downstream processing still runs.
        return [PaperSection(
            name="body", title="Body",
            text=text, word_count=len(text.split()),
        )]

    for i, match in enumerate(matches):
        title = match.group(1).strip()
        canonical = _canonicalise(title)
        start = match.end()
        end = matches[i + 1].start() if i + 1 < len(matches) else len(text)
        body = text[start:end].strip()
        if not body:
            continue
        sections.append(PaperSection(
            name=canonical, title=title.title(),
            text=body, word_count=len(body.split()),
        ))
    return sections


def _canonicalise(heading: str) -> str:
    h = heading.lower().strip()
    if "abstract" in h:               return "abstract"
    if "introduction" in h:           return "introduction"
    if "related" in h or "background" in h: return "related_work"
    if "method" in h or "approach" in h or "system" in h:
        return "methodology"
    if "experiment" in h:             return "experiments"
    if "result" in h or "evaluation" in h: return "results"
    if "discussion" in h:             return "discussion"
    if "conclusion" in h:             return "conclusion"
    if "reference" in h or "bibliography" in h: return "references"
    if "acknowledg" in h:             return "acknowledgements"
    return "other"


def parse_paper(pdf_bytes: bytes) -> ParsedPaper:
    full_text, meta = extract_text(pdf_bytes)
    sections = split_sections(full_text)
    logger.info("Parsed paper: %d pages, %d sections",
                meta.get("page_count", 0), len(sections))
    return ParsedPaper(metadata=meta, full_text=full_text, sections=sections)
