"""
ScholarAI Prompt Library
========================
All prompts are versioned and parameterized. Each prompt is the
result of multiple iterations of refinement — see the academic
report (Section 6.3) for the design rationale.

Design principles applied across every prompt:
  1. ROLE PRIMING: We assign Claude / GPT / Gemini / Llama a concrete
     academic identity ("You are a senior peer-reviewer...") so the
     model adopts the register of formal academic writing.
  2. CONSTRAINT FENCING: Hard rules ("NEVER fabricate...") appear
     before soft guidance to anchor model behaviour.
  3. STRUCTURED OUTPUT: We request JSON with an explicit schema for
     every task that downstream code parses, eliminating regex
     post-processing.
  4. FEW-SHOT WHERE NEEDED: Rewriting and citation tasks include
     mini exemplars; pure summarization does not (it bloats tokens
     for negligible gain).
  5. SELF-CHECK CLAUSE: The final instruction asks the model to
     re-read its draft against the rules before emitting JSON.
"""

# ---------------------------------------------------------------------------
# 1. SECTION SUMMARIZATION
# ---------------------------------------------------------------------------
SUMMARIZATION_PROMPT = """You are a senior academic peer-reviewer preparing a structured \
summary of a research paper section for a graduate-level reader.

SECTION NAME: {section_name}
SECTION TEXT:
\"\"\"
{section_text}
\"\"\"

INSTRUCTIONS
1. Produce a faithful, dense summary in 4-7 sentences.
2. Preserve technical terminology; do NOT over-simplify.
3. NEVER introduce facts, numbers, citations, or claims that are
   not present in the source text. If the source is ambiguous,
   write "unclear from source".
4. Maintain a neutral, third-person academic register
   (e.g., "The authors propose...", "The study reports...").
5. Do not begin with phrases like "This section discusses".
   Lead with the substantive contribution.
6. Output STRICT JSON with this schema and no extra commentary:

{{
  "section": "{section_name}",
  "summary": "<4-7 sentence summary>",
  "key_terms": ["term1", "term2", "term3"],
  "word_count": <integer>
}}

Before emitting JSON, silently verify that every claim in
your summary appears in the source. Then output JSON only."""

# ---------------------------------------------------------------------------
# 2. ACADEMIC REWRITING (PLAGIARISM REDUCTION)
# ---------------------------------------------------------------------------
REWRITING_PROMPT = """You are an expert academic editor specialising in paraphrasing \
research prose so it preserves meaning while substantially reducing surface-level \
overlap with the source.

ORIGINAL TEXT:
\"\"\"
{original_text}
\"\"\"

OBJECTIVES
- Preserve all factual claims, numbers, and citations exactly.
- Achieve <30% n-gram overlap with the source (target ~15-25%).
- Maintain a formal academic register suitable for publication.
- Vary sentence structure: combine short sentences, split long ones,
  invert subject/object where it reads naturally.
- Replace generic transitions ("In addition", "Furthermore") with
  specific connectives ("Building on this finding", "By contrast").

HARD CONSTRAINTS
- Do NOT add new claims, examples, or citations.
- Do NOT remove technical content; you may rephrase it.
- Do NOT use first-person pronouns unless the original does.
- Do NOT use em-dashes for stylistic flourish.

EXAMPLE
Original: "The model was trained on a dataset of 10,000 images and achieved \
an accuracy of 92%."
Rewritten: "Training on a corpus of 10,000 images yielded a classification \
accuracy of 92%."

Output STRICT JSON with this schema:
{{
  "rewritten_text": "<the paraphrased passage>",
  "preserved_terms": ["<technical terms kept verbatim>"],
  "structural_changes": "<one-line description of what you changed>"
}}

Verify your rewrite against the hard constraints before emitting JSON."""

# ---------------------------------------------------------------------------
# 3. INSIGHT / CONTRIBUTION EXTRACTION
# ---------------------------------------------------------------------------
INSIGHT_PROMPT = """You are an academic research analyst. Your task is to extract \
the *novel contributions* and *key insights* from a research paper, distinguishing \
them from background material.

PAPER CONTENT (concatenated sections):
\"\"\"
{paper_text}
\"\"\"

INSTRUCTIONS
1. Identify 3-6 distinct contributions. A contribution is something
   the authors *did* or *demonstrated*, not background context.
2. For each contribution, classify it as one of:
     - "methodological"  (new technique, algorithm, or framework)
     - "empirical"       (new dataset, measurement, or result)
     - "theoretical"     (new model, proof, or conceptual framing)
     - "applied"         (deployment, system, or case study)
3. Extract 3-5 key quantitative findings if present (numbers,
   percentages, benchmarks). If none exist, return an empty list.
4. Identify the single most important limitation acknowledged by
   the authors (or "not stated" if absent).

NEVER fabricate. If a category is empty, return an empty list.

Output STRICT JSON:
{{
  "contributions": [
    {{"type": "<category>", "statement": "<1-sentence claim>"}}
  ],
  "quantitative_findings": ["<finding with number>"],
  "primary_limitation": "<sentence or 'not stated'>",
  "novelty_score": <integer 1-10, your reviewer estimate>
}}"""

# ---------------------------------------------------------------------------
# 4. CITATION SUGGESTION (APA)
# ---------------------------------------------------------------------------
CITATION_PROMPT = """You are a reference librarian generating APA 7th edition \
in-text citations and reference list entries for a passage from a research paper.

PASSAGE:
\"\"\"
{passage}
\"\"\"

EXTRACTED METADATA (from PDF parser, may be incomplete):
- Title: {title}
- Authors: {authors}
- Year: {year}
- Venue: {venue}
- DOI: {doi}

INSTRUCTIONS
1. Generate a properly formatted APA 7 reference entry using ONLY
   the metadata above. If a field is missing, use "n.d." for date
   and omit other missing elements rather than inventing them.
2. Generate the corresponding parenthetical and narrative in-text
   citation forms.
3. If the passage paraphrases or quotes specific claims, suggest
   2-3 *types* of supporting works the author should cite (e.g.,
   "a foundational survey of transformer architectures"). Do NOT
   invent author names or paper titles.

Output STRICT JSON:
{{
  "reference_entry": "<APA 7 formatted reference>",
  "parenthetical": "<(Author, Year)>",
  "narrative": "<Author (Year)>",
  "suggested_supporting_work_types": ["<description>", "..."]
}}

Never invent author names, journals, or DOIs. Use only the metadata provided."""

# ---------------------------------------------------------------------------
# 5. SECTION CLASSIFICATION (used when PDF headings are unreliable)
# ---------------------------------------------------------------------------
SECTION_CLASSIFY_PROMPT = """Classify the following text block from a research paper \
into ONE of these canonical sections:

["abstract", "introduction", "related_work", "methodology",
 "experiments", "results", "discussion", "conclusion", "references", "other"]

TEXT BLOCK:
\"\"\"
{block}
\"\"\"

Output JSON: {{"section": "<one label>", "confidence": <0.0-1.0>}}"""

# ---------------------------------------------------------------------------
# 6. EVALUATION METRICS (used in Compare Mode for cross-model scoring)
# ---------------------------------------------------------------------------
LLM_JUDGE_PROMPT = """You are an impartial academic judge evaluating two summaries \
of the same source passage. Score each on a 1-10 scale across four dimensions.

SOURCE PASSAGE:
\"\"\"{source}\"\"\"

SUMMARY A:
\"\"\"{summary_a}\"\"\"

SUMMARY B:
\"\"\"{summary_b}\"\"\"

DIMENSIONS
- faithfulness: Are all claims supported by the source?
- coherence:    Does it read as a unified piece of academic prose?
- conciseness:  Is it dense without losing key information?
- register:     Does the tone match a published research paper?

Output JSON:
{{
  "scores_a": {{"faithfulness": x, "coherence": x, "conciseness": x, "register": x}},
  "scores_b": {{"faithfulness": x, "coherence": x, "conciseness": x, "register": x}},
  "winner": "A" | "B" | "tie",
  "rationale": "<one paragraph explaining your decision>"
}}"""


def get_prompt(name: str, **kwargs) -> str:
    """Single-entry helper for the model router."""
    registry = {
        "summarize": SUMMARIZATION_PROMPT,
        "rewrite": REWRITING_PROMPT,
        "insight": INSIGHT_PROMPT,
        "citation": CITATION_PROMPT,
        "classify": SECTION_CLASSIFY_PROMPT,
        "judge": LLM_JUDGE_PROMPT,
    }
    if name not in registry:
        raise ValueError(f"Unknown prompt: {name}")
    return registry[name].format(**kwargs)
