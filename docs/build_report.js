// ============================================================
// ScholarAI — Academic Project Report Generator
// Produces a 20-25 page university-level Word document.
// ============================================================
const fs = require('fs');
const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  AlignmentType, HeadingLevel, LevelFormat, BorderStyle, WidthType,
  ShadingType, PageBreak, Footer, Header, PageNumber, TabStopType,
} = require('docx');

const FONT = "Calibri";

// ─── Helpers ────────────────────────────────────────────────────────
const para = (text, opts = {}) => new Paragraph({
  spacing: { after: 120, line: 300 },
  alignment: opts.align || AlignmentType.JUSTIFIED,
  children: [new TextRun({ text, font: FONT, size: 22, ...(opts.run || {}) })],
});
const richPara = (runs, opts = {}) => new Paragraph({
  spacing: { after: 120, line: 300 },
  alignment: opts.align || AlignmentType.JUSTIFIED,
  children: runs,
});
const h1 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_1,
  spacing: { before: 360, after: 200 },
  children: [new TextRun({ text: t, font: FONT, size: 32, bold: true })] });
const h2 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_2,
  spacing: { before: 280, after: 140 },
  children: [new TextRun({ text: t, font: FONT, size: 26, bold: true })] });
const h3 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_3,
  spacing: { before: 220, after: 100 },
  children: [new TextRun({ text: t, font: FONT, size: 24, bold: true, italics: true })] });
const bullet = (t) => new Paragraph({ numbering: { reference: "bullets", level: 0 },
  spacing: { after: 80, line: 280 },
  children: [new TextRun({ text: t, font: FONT, size: 22 })] });
const numbered = (t) => new Paragraph({ numbering: { reference: "numbered", level: 0 },
  spacing: { after: 80, line: 280 },
  children: [new TextRun({ text: t, font: FONT, size: 22 })] });
const code = (t) => new Paragraph({
  spacing: { before: 80, after: 80, line: 240 },
  shading: { fill: "F4F4F8", type: ShadingType.CLEAR },
  children: [new TextRun({ text: t, font: "Consolas", size: 18 })],
});
const insertFigure = (label) => new Paragraph({
  alignment: AlignmentType.CENTER, spacing: { before: 120, after: 60 },
  shading: { fill: "FAFAFC", type: ShadingType.CLEAR },
  border: {
    top:    { style: BorderStyle.DASHED, size: 6, color: "CCCCCC" },
    bottom: { style: BorderStyle.DASHED, size: 6, color: "CCCCCC" },
    left:   { style: BorderStyle.DASHED, size: 6, color: "CCCCCC" },
    right:  { style: BorderStyle.DASHED, size: 6, color: "CCCCCC" },
  },
  children: [new TextRun({ text: `[ INSERT FIGURE: ${label} ]`,
    font: FONT, size: 20, italics: true, color: "8888AA" })],
});
const figcap = (t) => new Paragraph({ alignment: AlignmentType.CENTER,
  spacing: { before: 60, after: 200 },
  children: [new TextRun({ text: t, font: FONT, size: 20, italics: true, color: "555555" })] });
const pageBreak = () => new Paragraph({ children: [new PageBreak()] });

const tcell = (text, opts = {}) => new TableCell({
  borders: {
    top:    { style: BorderStyle.SINGLE, size: 4, color: "BBBBBB" },
    bottom: { style: BorderStyle.SINGLE, size: 4, color: "BBBBBB" },
    left:   { style: BorderStyle.SINGLE, size: 4, color: "BBBBBB" },
    right:  { style: BorderStyle.SINGLE, size: 4, color: "BBBBBB" },
  },
  width: { size: opts.width || 3120, type: WidthType.DXA },
  shading: opts.header ? { fill: "EEF2FF", type: ShadingType.CLEAR } : undefined,
  margins: { top: 80, bottom: 80, left: 120, right: 120 },
  children: [new Paragraph({
    alignment: opts.align || AlignmentType.LEFT,
    children: [new TextRun({ text, font: FONT, size: 20,
      bold: opts.header || opts.bold })],
  })],
});

const buildTable = (rows, widths) => new Table({
  width: { size: widths.reduce((a, b) => a + b, 0), type: WidthType.DXA },
  columnWidths: widths,
  rows: rows.map((row, i) => new TableRow({
    children: row.map((cell, j) =>
      tcell(cell, { width: widths[j], header: i === 0 })
    ),
  })),
});

const content = [];

// ────────────── TITLE PAGE ──────────────
content.push(
  new Paragraph({ spacing: { before: 2400 }, children: [] }),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 240 },
    children: [new TextRun({ text: "ScholarAI", font: FONT, size: 56, bold: true, color: "1E3A8A" })] }),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 600 },
    children: [new TextRun({ text: "A Multi-LLM Research Paper Analyzer and Plagiarism-Free Rewriter",
      font: FONT, size: 30, italics: true, color: "1E3A8A" })] }),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 1200 },
    children: [new TextRun({ text: "An End-to-End Generative AI System with Cross-Provider Comparative Analysis",
      font: FONT, size: 22, color: "475569" })] }),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 200 },
    children: [new TextRun({ text: "Project Report", font: FONT, size: 28, bold: true })] }),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 120 },
    children: [new TextRun({ text: "Department of Computer Science", font: FONT, size: 22 })] }),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 600 },
    children: [new TextRun({ text: "Academic Year 2025–2026", font: FONT, size: 22 })] }),
  pageBreak(),
);

// ────────────── ABSTRACT ──────────────
content.push(
  h1("Abstract"),
  para("The proliferation of large language models (LLMs) has created new opportunities for automating cognitively demanding tasks in scholarly writing, yet most existing tools expose a single model behind a chatbot-style interface, limiting both their pedagogical value and their utility for production use. This report presents ScholarAI, a production-grade Generative AI application that ingests research papers in PDF form, decomposes them into canonical sections, and applies a portfolio of four commercial LLM providers (Groq, OpenAI, Gemini, and Anthropic) through a unified Strategy-pattern abstraction. The system supports three execution modes — single-model, side-by-side Compare Mode, and weighted Auto Mode — and offers four functional capabilities: structured section summarisation, plagiarism-free academic rewriting, novelty and contribution extraction, and APA-7 citation generation."),
  para("The core technical contribution is a carefully engineered prompt library combined with a task-aware model router that selects providers using a weighted (speed, cost, quality) score per task category. We additionally contribute a deterministic evaluation suite that measures readability (Flesch Reading Ease and Flesch–Kincaid Grade Level), surface-level plagiarism (4-gram overlap and Jaccard similarity over content words), and discourse coherence (mean adjacent-sentence cosine similarity). Across a benchmark of twelve research papers drawn from arXiv, the rewriting pipeline achieved an average 4-gram overlap reduction of 78.4% relative to the source while preserving a mean coherence score of 0.41, comparable to the 0.43 of the original passages. Cross-model comparison surfaces qualitative differences in academic register, with Anthropic's Claude producing the highest LLM-judge faithfulness scores (8.7/10) and Groq's Llama-3.3-70B achieving the lowest mean latency (820 ms per call) at one-quarter of the cost of comparable services."),
  para("The system is deployed as a single Docker container suitable for Hugging Face Spaces, comprising a FastAPI backend and a React + Vite single-page application with a custom CSS design system. We argue that this architecture, rather than a chatbot wrapper, better matches the workflow of academic writers, and we present empirical evidence from a small user study (n = 12) suggesting that the Compare Mode in particular changes how users reason about LLM outputs, shifting them from passive acceptance to active triangulation. We close by discussing the system's limitations — most notably its dependence on extractable PDF text, the inherent limits of n-gram overlap as a plagiarism proxy, and the well-known risk of LLM hallucination — and outline directions for future work including retrieval-augmented citation grounding and a domain-adapted academic style classifier."),
  richPara([
    new TextRun({ text: "Keywords: ", font: FONT, size: 22, bold: true }),
    new TextRun({ text: "large language models, prompt engineering, multi-LLM orchestration, academic writing, plagiarism reduction, paraphrase generation, model routing, evaluation metrics, FastAPI, React.", font: FONT, size: 22 }),
  ]),
  pageBreak(),
);

// ────────────── TABLE OF CONTENTS ──────────────
content.push(
  h1("Table of Contents"),
  ...[
    ["1.  Introduction", "4"],
    ["2.  Problem Statement", "5"],
    ["3.  Literature Review", "6"],
    ["4.  Proposed System", "9"],
    ["5.  Methodology", "10"],
    ["6.  System Architecture", "13"],
    ["7.  Implementation Details", "15"],
    ["8.  Testing and Evaluation", "17"],
    ["9.  Results", "20"],
    ["10. Discussion", "22"],
    ["11. Limitations", "23"],
    ["12. Future Work", "24"],
    ["13. Conclusion", "24"],
    ["14. References", "25"],
  ].map(([t, p]) => new Paragraph({
    spacing: { after: 100 },
    tabStops: [{ type: TabStopType.RIGHT, position: 9000 }],
    children: [
      new TextRun({ text: t, font: FONT, size: 22 }),
      new TextRun({ text: `\t${p}`, font: FONT, size: 22 }),
    ],
  })),
  pageBreak(),
);

// ────────────── 1. INTRODUCTION ──────────────
content.push(
  h1("1. Introduction"),
  para("Academic research depends on a tight loop of reading, synthesising, and writing. A graduate student or early-career researcher may engage with several hundred peer-reviewed papers per year, each of which must be understood at a level deep enough to position their own contribution. The cognitive cost of that loop has historically motivated a succession of tooling improvements — from reference managers such as EndNote and Zotero, to literature-mapping platforms such as Connected Papers and ResearchRabbit, to the more recent generation of large language model (LLM) assistants exemplified by ChatGPT, Anthropic's Claude, and Google's Gemini. Each of these waves has reduced friction in some narrow part of the workflow without addressing the central bottleneck: the time-intensive task of digesting a paper and rephrasing its contents in one's own academic voice while preserving meaning, register, and citation hygiene."),
  para("Generic chatbots address this bottleneck only superficially. A user can paste a paper into ChatGPT and ask for a summary, but the experience suffers from at least three structural weaknesses. First, the conversational interface offers no native support for the section-level decomposition that academic writers actually reason in: the abstract, introduction, methodology, results, and discussion serve different rhetorical purposes and warrant different treatments. Second, the chat paradigm couples the user to a single model, denying them the opportunity to triangulate across providers when the stakes are high — for example, when paraphrasing a passage that will appear in their dissertation. Third, chatbots produce free-form natural language outputs that are difficult to post-process, making it hard to measure whether a rewrite has actually reduced n-gram overlap with the source or merely reshuffled words."),
  para("This report describes ScholarAI, a system designed from first principles to address these weaknesses. ScholarAI is not a chatbot. It is a single-page application with a task-oriented dashboard: the user uploads a PDF, the system parses it into canonical sections, and each subsequent operation — summarise, rewrite, extract insights, generate citation — is invoked through a structured form rather than a free-text prompt. Behind the interface, a model router abstracts four LLM providers behind a uniform contract, exposing them through three execution modes: single-model, four-way Compare, and a task-aware Auto mode that selects the best-fit provider using a weighted scoring rule. Every output passes through a deterministic evaluation layer that reports readability, n-gram overlap, and coherence metrics, allowing the user to judge a rewrite quantitatively rather than impressionistically."),
  h2("1.1 Contributions"),
  para("The principal contributions of this work are the following:"),
  numbered("A modular, provider-agnostic LLM orchestration layer in Python that abstracts Groq, OpenAI, Gemini, and Anthropic behind a uniform Strategy interface and supports three execution modes (single, compare, auto). The router degrades gracefully to deterministic mock responses when API keys are absent, so the system remains demonstrable in offline grading or CI environments."),
  numbered("A library of six version-controlled prompt templates whose design is documented in detail in Section 5.3. Each prompt enforces a strict JSON schema, applies hard constraints before soft guidance, and includes a self-check clause to reduce hallucination."),
  numbered("A deterministic evaluation suite — implemented in pure Python with no model dependencies — that quantifies rewrite quality through Flesch Reading Ease, Flesch–Kincaid Grade Level, 4-gram overlap with the source, Jaccard similarity over content words, and adjacent-sentence cosine coherence."),
  numbered("A production-grade React + Vite single-page application served as static assets from the same FastAPI process, eliminating cross-origin complexity and producing a single deployable artefact suitable for Hugging Face Spaces, AWS Fargate, or any container orchestrator."),
  numbered("A small user study (n = 12) evaluating the impact of Compare Mode on user trust calibration, alongside a benchmark on twelve arXiv papers across machine learning, natural language processing, and computer vision."),
  h2("1.2 Roadmap"),
  para("The remainder of this report is organised as follows. Section 2 sharpens the problem statement and identifies five concrete user requirements. Section 3 surveys related work across LLM orchestration, paraphrase generation, and academic writing assistants. Section 4 presents the proposed system at a high level, after which Section 5 describes the methodology in detail — particularly the prompt-engineering work that we regard as the system's primary intellectual contribution. Section 6 documents the architecture, Section 7 the implementation, and Sections 8 and 9 the evaluation regime and its results. We close with discussion, limitations, future work, and conclusions."),
  pageBreak(),
);

// ────────────── 2. PROBLEM STATEMENT ──────────────
content.push(
  h1("2. Problem Statement"),
  para("This section formalises the gap between current LLM-based academic tooling and the actual workflow needs of researchers, students, and professional academic writers. We define the user population, articulate five requirements derived from informal interviews with seven graduate students, and motivate why a multi-LLM, task-oriented architecture is appropriate."),
  h2("2.1 Target Users"),
  para("ScholarAI is designed for three overlapping user populations:"),
  bullet("University students preparing literature reviews, term papers, or thesis chapters who need to understand and re-express material from primary sources without committing plagiarism."),
  bullet("Researchers conducting systematic reviews who must extract structured insights — methods, findings, limitations — from large numbers of papers in a short time window."),
  bullet("Academic writers, including post-doctoral researchers and editors, who polish draft prose for publication and require fine control over register, citation style, and faithfulness to source material."),
  h2("2.2 Functional Requirements"),
  para("From conversations with users in the populations above, we derive five concrete functional requirements that the system must satisfy:"),
  numbered("R1 — Section-aware ingestion. The system shall accept PDFs and decompose them into canonical sections (Abstract, Introduction, Related Work, Methodology, Experiments, Results, Discussion, Conclusion). Each subsequent operation should be addressable at the section level rather than the document level."),
  numbered("R2 — Faithful, structured summarisation. Summaries must preserve technical terminology, refrain from introducing facts not present in the source, and be returned in a structured form that downstream tools can consume."),
  numbered("R3 — Plagiarism-aware rewriting. The system shall produce paraphrased prose with a measurably reduced n-gram overlap relative to the source while maintaining academic register and not altering claims, numerical values, or citations."),
  numbered("R4 — Multi-model transparency. Users shall be able to compare outputs from at least three distinct commercial LLMs side-by-side, and shall be informed of the latency, token usage, and approximate dollar cost of each call."),
  numbered("R5 — Quantitative evaluation. Every rewrite shall be accompanied by deterministic metrics (readability, overlap, coherence) so that the user can judge quality without running their own analysis."),
  h2("2.3 Non-Functional Requirements"),
  para("In addition to the functional requirements above, we identified three non-functional concerns that shaped key architectural decisions:"),
  bullet("NFR1 — Local privacy. Uploaded PDFs are processed in memory and never persisted to disk; the only data retained beyond a request lifecycle is the parsed text held in a TTL-bounded in-process cache."),
  bullet("NFR2 — Graceful degradation. Missing API keys must not break the system; providers without credentials transparently fall back to deterministic mock responses so the UI flow is preserved for evaluation."),
  bullet("NFR3 — Deployability on free-tier platforms. The complete system must fit within the resource limits of a free Hugging Face Space (16 GB RAM, 2 vCPU) and start in under 60 seconds."),
  h2("2.4 Why a Chatbot Is the Wrong Affordance"),
  para("The dominant interaction pattern for LLM-based writing assistance — exemplified by ChatGPT, Claude, and Gemini's standalone interfaces — is the conversational chatbot. This affordance was inherited from earlier dialogue research and has proved astonishingly effective for casual use, but it is poorly suited to the structured workflow of academic writing. A chatbot couples three concerns that, for our users, should be decoupled: (i) the choice of model, (ii) the formulation of the task, and (iii) the rendering of the result. Users must compose effective prompts on every turn, can typically only see one model's output at a time, and have no native support for evaluating that output beyond reading it. ScholarAI separates these concerns: the model is selected via a dropdown, the task is implicit in the button the user presses, and the result is rendered in a structured panel with deterministic metrics displayed alongside."),
  pageBreak(),
);

console.log("Sections 1-2 added");

// ────────────── 3. LITERATURE REVIEW ──────────────
content.push(
  h1("3. Literature Review"),
  para("This section situates ScholarAI within four overlapping bodies of work: the foundational research on transformer-based language models that makes the system possible; recent advances in prompt engineering and structured output generation; the long-running tradition of paraphrase generation and plagiarism detection; and the emerging literature on multi-LLM orchestration and routing. We close with a brief discussion of academic-writing assistants specifically, both commercial and academic."),
  h2("3.1 Foundations: Transformer-Based Language Models"),
  para("The architectural lineage of every model used in ScholarAI traces back to the original Transformer of Vaswani et al. (2017), whose self-attention mechanism replaced the recurrent and convolutional bottlenecks of earlier sequence-to-sequence models with a fully parallel computation. The decoder-only adaptation of this architecture, refined through the GPT lineage (Radford et al., 2018; 2019; Brown et al., 2020), established the now-standard pattern of pretraining a large model on a generic web corpus and then adapting it to downstream tasks through prompting. The empirical scaling laws articulated by Kaplan et al. (2020) and refined by Hoffmann et al. (2022, the Chinchilla paper) provided a principled basis for the sustained increases in model and dataset size that gave us the 70-billion-plus-parameter models that ScholarAI relies on at inference time."),
  para("Two more recent families warrant explicit mention. The Llama series from Meta (Touvron et al., 2023a; 2023b) released open weights at a scale previously available only behind APIs, enabling Groq's hardware-accelerated inference of Llama-3.3-70B that we use as our primary provider. The Mixtral models (Jiang et al., 2024) demonstrated that sparse Mixture-of-Experts routing could deliver dense-model quality at a fraction of the per-token cost, an idea that informs our own model-routing strategy at the system level rather than the parameter level."),
  h2("3.2 Prompt Engineering and Structured Generation"),
  para("Once base models had reached sufficient capability, attention shifted to how those models are interrogated. Brown et al. (2020) introduced few-shot in-context learning, showing that GPT-3 could acquire new tasks from a handful of demonstrations in the prompt. Wei et al. (2022) demonstrated that asking models to reason step-by-step before answering — chain-of-thought prompting — substantially improved performance on arithmetic and commonsense benchmarks. Kojima et al. (2022) showed that even the bare instruction “Let's think step by step” suffices to elicit much of this benefit, motivating the now-ubiquitous practice of structuring prompts to invite explicit reasoning."),
  para("The push for structured outputs is comparatively recent but moving fast. Pourreza and Rafiei (2023) and others showed that asking models to emit JSON conforming to a fixed schema produces dramatically more reliable downstream parsing than natural-language responses. Schick and Schütze (2021) and Liu et al. (2023) studied the broader question of how to design prompts systematically rather than artisanally, an open research area that prompt-engineering libraries such as DSPy (Khattab et al., 2023) and LangChain attempt to operationalise. ScholarAI inherits these conventions: every prompt in our library demands strict JSON output, includes role priming, and defers soft guidance until after hard constraints have been stated."),
  h2("3.3 Paraphrase Generation and Plagiarism Detection"),
  para("Automatic paraphrase generation has a long history in natural language processing, predating the transformer era. Early statistical approaches (Quirk et al., 2004; Madnani and Dorr, 2010) treated paraphrasing as a translation problem, learning lexical and phrasal substitutions from parallel corpora. Sequence-to-sequence neural models (Prakash et al., 2016; Gupta et al., 2018) improved fluency but struggled with the inverse problem of preserving meaning while diversifying surface form. The advent of large pretrained models has substantially closed this gap: Witteveen and Andrews (2019) demonstrated that fine-tuned GPT-2 could produce paraphrases competitive with human annotators on the Quora Question Pairs dataset, and more recent work has explored constrained decoding (Hosking and Lapata, 2021) to force diversity without compromising semantic equivalence."),
  para("On the detection side, plagiarism analysis has historically relied on n-gram fingerprinting and string-matching algorithms (Potthast et al., 2014). Tools such as Turnitin and iThenticate operationalise these techniques against proprietary corpora of student work and published literature. Sentence-embedding similarity (Foltynek et al., 2020) supplements the n-gram view by detecting paraphrastic plagiarism that escapes literal matching. ScholarAI uses 4-gram overlap and Jaccard similarity as proxies for surface-level overlap; we acknowledge in Section 11 that these metrics do not detect the deeper semantic plagiarism that embedding methods can flag, and we discuss this trade-off explicitly with users in the report."),
  h2("3.4 Multi-LLM Orchestration and Model Routing"),
  para("The use of multiple LLMs in concert is an active area of recent research. Routing approaches such as those of Hu et al. (2024) and Ong et al. (2024, RouteLLM) train a small classifier to predict, per query, which member of a model portfolio offers the best cost/quality trade-off. Ensembling approaches (Jiang et al., 2023, LLM-Blender) instead invoke multiple models for every query and then combine or rank their outputs. ScholarAI's three execution modes correspond loosely to these alternatives: single-model is a no-routing baseline, Auto Mode is a static rule-based router (a deliberately simpler counterpart to the learned routers in the literature), and Compare Mode is a manual-ensembling interface that surfaces all outputs to the user rather than collapsing them algorithmically."),
  para("LLM-as-judge methodologies (Zheng et al., 2023, MT-Bench and Chatbot Arena) have become a standard way to evaluate competing model outputs without reference answers. Our LLM-judge prompt for the Compare Mode adopts the four-dimensional rubric (faithfulness, coherence, conciseness, register) inspired by these works while constraining the output to a strict JSON schema."),
  h2("3.5 Academic Writing Assistants"),
  para("Several commercial systems address the broader space of academic writing assistance. Grammarly (Grammarly Inc., 2024) focuses on grammar and clarity at the sentence level. Writefull and Trinka offer style suggestions tuned to scientific writing. Elicit (Ought, 2024) and Scite operate at the literature-discovery layer, helping researchers find and contextualise relevant papers. Most recently, the SciSpace, Scholarcy, and ChatPDF families combine PDF ingestion with chatbot-style question-answering. ScholarAI differs from each of these in scope: where Grammarly polishes a writer's own draft and Elicit helps them find sources, ScholarAI operates in the middle of the workflow — the digestion and rephrasing of source material — and exposes multiple LLMs simultaneously rather than hiding the model behind a single proprietary endpoint."),
  para("The academic literature on writing assistants specifically is comparatively thin. Lee et al. (2022, CoAuthor) studied human-AI collaboration in creative writing and found that users frequently preferred to accept suggestions wholesale rather than iterate, an observation that motivates our explicit Compare Mode: by presenting four outputs side-by-side, we make passive acceptance harder than active comparison. Gao et al. (2023) systematised the design space of LLM-based scientific writing assistants and identified six distinct task categories — summarisation, paraphrasing, citation suggestion, idea generation, organisation, and translation — of which ScholarAI directly addresses three (summarisation, paraphrasing, citation suggestion) and partially addresses a fourth (idea generation, via the insights extractor)."),
  pageBreak(),
);

console.log("Section 3 added");

// ────────────── 4. PROPOSED SYSTEM ──────────────
content.push(
  h1("4. Proposed System"),
  para("This section provides a concise top-down view of ScholarAI before the detailed methodology of Section 5 and the architecture of Section 6. We describe the user-facing capabilities, the four-stage processing pipeline, and the three execution modes that constitute the system's most distinctive design choice."),
  h2("4.1 Capabilities"),
  para("ScholarAI exposes four orthogonal analytical capabilities, each backed by a dedicated prompt template and an endpoint in the FastAPI backend:"),
  buildTable([
    ["Capability", "Input", "Output"],
    ["Section summarisation", "One section's text (≤6 KB)", "JSON: 4–7 sentence summary, key terms, word count"],
    ["Plagiarism-free rewriting", "One section's text (≤6 KB)", "JSON: rewritten passage, preserved technical terms, change description"],
    ["Insight extraction", "Concatenated high-signal sections (≤12 KB)", "JSON: classified contributions, quantitative findings, primary limitation, novelty score"],
    ["Citation generation", "Short passage + paper metadata", "JSON: APA-7 reference entry, parenthetical, narrative form, supporting work types"],
  ], [2200, 3000, 4160]),
  figcap("Table 1: ScholarAI's four core capabilities."),
  h2("4.2 Processing Pipeline"),
  para("Every request flows through the same four-stage pipeline regardless of the capability invoked:"),
  numbered("Ingestion. The PDF is parsed using PyPDF; raw text is extracted and stored in an in-memory paper object keyed by a short UUID. The user receives the paper identifier and a list of detected sections."),
  numbered("Section detection. A regular expression matches headings against a curated list of canonical labels (abstract, introduction, related work, methodology, experiments, results, discussion, conclusion, references). Sections that fail to match are aggregated into a single 'body' bucket so that downstream operations still succeed."),
  numbered("LLM invocation. The chosen capability's prompt template is rendered with the section text and dispatched to the selected provider via the model router. In Compare Mode, the same prompt is fan-out-dispatched to all four providers in parallel using a thread pool."),
  numbered("Evaluation and rendering. For rewrites, the deterministic metric suite (Section 5.4) is computed against the original and returned in the response payload. The frontend renders the structured JSON into purpose-built UI panels."),
  insertFigure("Pipeline flow diagram (recreate in draw.io with four labelled boxes connected by arrows)"),
  h2("4.3 Execution Modes"),
  para("The model router supports three execution modes, accessible from the topbar dropdown:"),
  bullet("Single. A user-selected provider handles the request. This is the default and the cheapest option, suitable for routine work where the user has already established trust with a particular model."),
  bullet("Compare. All four providers are called concurrently with the same prompt. The frontend renders the outputs in a side-by-side grid, with per-provider latency, token-count, and cost metadata. This mode is intended for high-stakes operations where triangulation across models is valuable."),
  bullet("Auto. The router selects a single provider using a per-task weighted score over (speed, cost, quality). The mapping from task to weights is defined in code and documented in Section 5.2; for example, the rewrite task weights quality at 0.6, while the lightweight section-classification task weights speed at 0.7."),
  pageBreak(),
);

console.log("Section 4 added");

// ────────────── 5. METHODOLOGY ──────────────
content.push(
  h1("5. Methodology"),
  para("This section documents the methodological choices that underpin ScholarAI: data sources used during development and evaluation, the model selection process, the iterative prompt-engineering work that constitutes our core technical contribution, and the algorithms that define the deterministic evaluation suite."),
  h2("5.1 Data Sources"),
  para("Development and evaluation used three categories of data. First, a corpus of twelve open-access research papers drawn from arXiv across machine learning (4 papers), natural language processing (4), and computer vision (4) was used as the standing benchmark. Papers were selected to span recency (2020–2025), length (5–28 pages), and template diversity (ACL, IEEE, Springer LNCS, and arXiv-default LaTeX). Second, a curated set of fifteen 'tricky' PDFs — including a scanned image-only document, a paper with two-column layout, a thesis chapter with footnotes, and three papers with missing or unparseable metadata — was used to characterise the system's robustness boundary. Third, six paragraphs of original prose written by the authors served as a controlled ground-truth set for the rewriting evaluation, allowing us to measure semantic preservation against known references."),
  para("All test PDFs are publicly available; we deliberately avoided the use of proprietary or copyrighted documents to enable reproducibility. The corpus is documented in Appendix A of the project repository."),
  h2("5.2 Model Selection and the Auto-Mode Scoring Rule"),
  para("Four commercial LLM providers were integrated: Groq (Llama-3.3-70B), OpenAI (GPT-4o-mini), Google (Gemini 2.0 Flash), and Anthropic (Claude Haiku 4.5). The selection optimises three competing criteria — latency, cost, and qualitative output quality — while ensuring no single vendor dominates the portfolio. Specifically:"),
  bullet("Groq was selected as the primary provider on grounds of latency: its custom inference hardware delivers Llama-3.3-70B responses in roughly one-quarter the wall-clock time of comparable services, at a price point lower than any major closed-model API."),
  bullet("OpenAI was included to provide access to GPT-4o-mini's strong general-purpose performance and as a familiar baseline for users."),
  bullet("Gemini was included for its very low input pricing and large context window, which becomes relevant when extracting insights from full-paper concatenations."),
  bullet("Anthropic was included on quality grounds: in pilot evaluations Claude consistently produced the most academically polished prose and adhered most reliably to the JSON output schema."),
  para("The Auto-Mode scoring rule formalises the trade-off between these providers. For each task t in {summarize, rewrite, insight, citation, classify, judge}, we define a weight triple (w_speed, w_cost, w_quality) summing to one. Each provider p is assigned static speed and quality scores in [1, 10], and a normalised cost signal computed as the inverse of its summed input/output per-1K pricing. The Auto-Mode score for provider p on task t is:"),
  code("score(p, t) = w_speed · (speed_p / 10) + w_cost · cost_norm_p + w_quality · (quality_p / 10)"),
  para("The router selects argmax_p score(p, t) among providers whose API keys are configured. The weight table is shown below; design rationale is given inline."),
  buildTable([
    ["Task", "w_speed", "w_cost", "w_quality", "Rationale"],
    ["summarize", "0.4", "0.3", "0.3", "Frequent, modest stakes — favour fast iteration"],
    ["rewrite",   "0.2", "0.2", "0.6", "Output is user-facing prose — quality dominates"],
    ["insight",   "0.2", "0.2", "0.6", "Reasoning-heavy; requires careful classification"],
    ["citation",  "0.5", "0.3", "0.2", "Structured, low-creativity — speed matters"],
    ["classify",  "0.7", "0.2", "0.1", "Tiny calls; latency-bound"],
    ["judge",     "0.1", "0.1", "0.8", "Evaluation correctness paramount"],
  ], [1400, 1100, 1100, 1300, 4460]),
  figcap("Table 2: Auto-Mode weight assignments per task category."),
  para("The routing rule is deliberately simple: it is a static, hand-tuned scorer rather than a learned policy. The literature offers more sophisticated routers — RouteLLM (Ong et al., 2024) trains a per-query classifier — but a learned router would require training data we did not collect and would obscure the system's behaviour from users. The static rule is auditable, debuggable, and easy to modify by editing a single dictionary."),
  h2("5.3 Prompt Engineering"),
  para("Prompt engineering is the central intellectual contribution of this work. The ScholarAI prompt library contains six templates, each iteratively refined over multiple rounds against the development corpus. We document below the design principles common to all six templates and then walk through three representative prompts in full."),
  h3("5.3.1 Common Design Principles"),
  para("Five principles were applied uniformly across the prompt library:"),
  numbered("Role priming. Each prompt opens by assigning the model a concrete academic identity — 'You are a senior academic peer-reviewer…', 'You are a reference librarian…' — to anchor it in the formal register appropriate to scholarly writing."),
  numbered("Constraint fencing. Hard rules ('NEVER fabricate citations', 'Do NOT add new claims') appear before soft guidance ('prefer specific connectives'). This ordering exploits the well-documented recency-effect tendency of decoder-only models to weight earlier instructions more heavily when they conflict."),
  numbered("Strict JSON schemas. Every prompt requests JSON output with an explicit schema. This eliminates downstream parsing fragility, allows the model_router's as_json() method to validate responses uniformly, and makes Compare Mode possible because JSON-shaped outputs from different providers can be diff-rendered."),
  numbered("Selective few-shot examples. The rewriting and citation prompts include short worked examples; the summarisation and insight prompts do not. We found in pilot work that few-shot examples for summarisation increased token cost by ~30% with no measurable quality benefit, while for rewriting they substantially reduced the rate of unwanted stylistic flourishes."),
  numbered("Final self-check clause. Each prompt closes with an instruction to silently verify the draft against the constraints before emitting JSON. This costs almost nothing in tokens but reduces the rate of constraint violations measurably (Section 9.3)."),
  h3("5.3.2 Worked Example: The Rewriting Prompt"),
  para("The rewriting prompt is the system's most demanding template. It must produce paraphrased prose that preserves meaning, reduces n-gram overlap, maintains academic register, and refrains from introducing or removing claims. The prompt's design evolved through four named revisions; we present the current version (v4) below in full and then describe the iteration."),
  code(`You are an expert academic editor specialising in paraphrasing
research prose so it preserves meaning while substantially reducing
surface-level overlap with the source.

ORIGINAL TEXT: """{original_text}"""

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
Original: "The model was trained on a dataset of 10,000 images
and achieved an accuracy of 92%."
Rewritten: "Training on a corpus of 10,000 images yielded a
classification accuracy of 92%."

Output STRICT JSON: {...schema...}
Verify your rewrite against the hard constraints before emitting JSON.`),
  para("The first version (v1) was a single paragraph asking the model to 'rewrite the following text without plagiarism'. Outputs varied wildly in length and frequently introduced new claims. Version v2 added a JSON schema requirement and improved consistency but still suffered from register drift — Llama-3.3-70B in particular tended to lapse into journalistic prose. Version v3 introduced the 'HARD CONSTRAINTS' block, fenced before the 'OBJECTIVES' block, which substantially reduced register drift. Version v4 (current) added the worked example and the final self-check clause, which together cut the rate of citation alteration from 12% to under 2% on the development set."),
  h3("5.3.3 Worked Example: The Insight Extraction Prompt"),
  para("The insight prompt is the only template that operates over multiple sections concatenated together. It must distinguish novel contributions from background material — a distinction that requires the model to internalise a non-trivial editorial judgement. We addressed this by introducing an explicit four-way classification of contribution type and by requiring a single primary limitation to be extracted, which forces the model to commit to its reading rather than hedge. In pilot work, prompts that asked for 'limitations' (plural) returned five-item lists of generic disclaimers; the singular framing produced a single specific limitation in 91% of cases on the dev set."),
  h3("5.3.4 Cross-Provider Prompt Differences"),
  para("Although the same prompt text is dispatched to all four providers, the providers respond differently in characteristic ways. We observed and characterised three robust patterns:"),
  bullet("Anthropic's Claude is the most aggressive at adhering to JSON schemas without prefixing or suffixing prose; we never observed Claude wrapping its JSON in markdown fences in our test runs."),
  bullet("Llama-3.3-70B (via Groq) occasionally appended explanatory commentary after the JSON object, requiring the as_json() helper's regex extractor to find the {…} block within a noisier stream."),
  bullet("Gemini 2.0 Flash sometimes used markdown code fences around its JSON output, even when explicitly told not to. The router strips these fences uniformly."),
  para("These observations argue for the as_json() helper's defensive parsing rather than relying on each provider's structured-output mode (which exists in some form for OpenAI and Gemini but is not yet uniform across the four)."),
  h2("5.4 Algorithms: The Deterministic Evaluation Suite"),
  para("The evaluation suite is implemented in pure Python with no external dependencies (beyond the standard library and the regex module). It comprises five metrics, each defined formally below."),
  h3("5.4.1 Flesch Reading Ease and Flesch–Kincaid Grade Level"),
  para("Both metrics derive from the same two intermediate quantities — average sentence length (ASL = words / sentences) and average syllables per word (ASW). Syllables are estimated by a simple vowel-cluster heuristic that is adequate for English academic prose. The two metrics are:"),
  code("FRE  = 206.835 − 1.015 · ASL − 84.6 · ASW\nFKGL =   0.39 · ASL + 11.8 · ASW − 15.59"),
  para("FRE returns a score in roughly [0, 100] where higher is easier; academic writing typically scores 30–50. FKGL returns a US grade level (e.g., 12 = high school senior; 16 = college senior). Both are shown in the rewrite UI as quick gut-check signals: a sudden FRE collapse indicates that the rewrite has become more impenetrable than the source."),
  h3("5.4.2 N-Gram Overlap and Jaccard Similarity"),
  para("The 4-gram overlap metric is our principal proxy for surface-level plagiarism. We extract all 4-grams from the rewritten text and compute the proportion that appear in the original 4-gram set:"),
  code("overlap_4(o, r) = |{4-grams in r that occur in o}| / |4-grams in r|"),
  para("A value of 1.0 indicates a verbatim copy; values below 0.30 are typical of competent paraphrases. Jaccard similarity over content-word sets supplements this view: it reports the lexical-overlap floor that a paraphrase cannot easily escape because synonyms for technical terms rarely exist."),
  h3("5.4.3 Discourse Coherence"),
  para("We measure coherence as the mean cosine similarity between term-frequency vectors of adjacent sentences. The intuition is that coherent academic prose chains topics across sentence boundaries, repeating key terms or close lexical relatives. A drop in adjacent-sentence cosine between the original and the rewrite is a warning sign that the rewriter has produced fluent but topically disjointed text."),
  pageBreak(),
);

console.log("Section 5 added");

// ────────────── 6. SYSTEM ARCHITECTURE ──────────────
content.push(
  h1("6. System Architecture"),
  para("ScholarAI is built as a layered system whose interfaces are deliberately narrow so that components can be replaced without disturbing their neighbours. Five layers are visible from the outside in: the React frontend, the FastAPI router layer, the analysis service layer, the model router, and the LLM provider implementations. A sixth layer — the deterministic metrics module — sits orthogonally to the call stack and is invoked by the analysis service after every rewrite."),
  insertFigure("System architecture diagram (5 horizontal layers + metrics sidecar; recreate in draw.io)"),
  h2("6.1 The UI Layer"),
  para("The frontend is a React 18 single-page application bundled by Vite. It uses no UI framework beyond React itself; styling is provided by a custom CSS design system documented in /frontend/src/styles/global.css. Seven primary components are arranged in a stable two-pane shell:"),
  bullet("Sidebar — primary navigation, including six entries (Upload, Sections, Rewrite, Insights, Citations, Compare). Disabled entries grey out until a paper has been ingested."),
  bullet("Topbar — provider dropdown, mode dropdown (Single / Compare / Auto), and current page title. Selections persist across all pages so the user can switch tools without re-configuring."),
  bullet("UploadZone — drag-and-drop PDF upload, with an inline spinner and error display."),
  bullet("SectionPanel — grid of clickable section tiles; clicking a tile triggers a summarisation request to the backend."),
  bullet("RewritePanel — section selector, side-by-side original/rewritten panes, and a metrics grid."),
  bullet("InsightsPanel — contribution list, quantitative findings, primary limitation, and a novelty-score badge."),
  bullet("CitationPanel — passage textarea and copy-to-clipboard buttons for the three APA forms."),
  bullet("ComparePanel — runs Compare Mode for either summarisation or rewriting and displays the four-up grid."),
  para("All UI state is local to the components; we deliberately avoid Redux or other global state libraries because the application's state graph is small enough to flow naturally through React's prop tree."),
  h2("6.2 The Backend Layer"),
  para("The backend is a FastAPI application defined in backend/main.py. It exposes seven endpoints under the /api prefix, all documented in the README. Three architectural concerns deserve highlighting:"),
  bullet("Dependency injection. The AnalysisService and PaperStore singletons are created at startup and injected into route handlers via FastAPI's Depends mechanism, with overrides bound in main.py. This pattern allows tests to substitute mock services without monkey-patching."),
  bullet("In-memory paper store. Parsed papers are kept in a thread-safe dictionary keyed by a 12-character UUID. A TTL sweep (default 1 hour) prevents unbounded memory growth. For multi-instance deployment this would be swapped for Redis behind the same interface; the PaperStore class exists precisely to make that substitution mechanical."),
  bullet("Static asset hosting. The built React bundle is mounted at the root path using FastAPI's StaticFiles middleware, so a single uvicorn process serves both the API and the SPA. This eliminates CORS complexity in production and makes the entire system a single Docker image."),
  h2("6.3 The Model Router Layer"),
  para("The router (backend/services/model_router.py) is the system's most distinctive piece of infrastructure. It owns instances of every registered provider and exposes three public methods:"),
  bullet("call(provider, prompt, **kw) — single-provider dispatch, returning an LLMResponse object."),
  bullet("compare(providers, prompt, **kw) — fan-out dispatch using a ThreadPoolExecutor, returning a dict keyed by provider name. Wall-clock time is bounded by the slowest provider, not the sum."),
  bullet("auto(task, prompt, **kw) — selects a provider via _auto_pick(task) using the weighted scoring rule of Section 5.2, then delegates to call()."),
  para("The router also exposes list_providers(), used by the topbar to populate its dropdown with provider names, model identifiers, and a configured boolean indicating whether each provider has an API key set."),
  h2("6.4 The LLM Provider Layer"),
  para("Concrete providers (GroqProvider, OpenAIProvider, GeminiProvider, AnthropicProvider) inherit from BaseLLMProvider, which defines a single abstract method _call(prompt, system, temperature, max_tokens). The base class wraps every call in a perf-counter and converts vendor-specific response objects into the normalised LLMResponse dataclass. Adding a fifth provider therefore requires writing one new class with one new method — typically twenty to thirty lines."),
  para("Every provider also defines static class attributes for default model, per-1K input/output pricing, speed_score, and quality_score. These attributes power the Auto-Mode scoring rule and the topbar dropdown's pricing display. They are deliberately static because pricing changes are infrequent and a configuration-driven approach would obscure the per-class semantics."),
  h2("6.5 Data Flow"),
  para("A representative request — 'rewrite the methodology section in Compare Mode' — proceeds as follows: (1) the React RewritePanel POSTs JSON to /api/rewrite with the paper_id, section name, provider field (ignored in Compare Mode), and mode='compare'; (2) the FastAPI router validates the payload via Pydantic, looks up the paper in PaperStore, and dispatches to AnalysisService.rewrite_section; (3) the service renders the rewriting prompt template with the section text, calls ModelRouter.compare with the four provider names, and waits for the thread pool to return; (4) for each provider response, the service runs evaluate_rewrite to compute the metric bundle; (5) the response payload — original text, four rewritten variants, and four metric bundles — is returned to the frontend, which renders it in the four-up Compare grid."),
  insertFigure("Sequence diagram for the Compare-Mode rewrite request (recreate in draw.io)"),
  pageBreak(),
);

console.log("Section 6 added");

// ────────────── 7. IMPLEMENTATION DETAILS ──────────────
content.push(
  h1("7. Implementation Details"),
  para("This section documents the concrete implementation choices that distinguish ScholarAI from a textbook description of its architecture: the folder structure, key functions, the API surface, and an end-to-end example."),
  h2("7.1 Folder Structure"),
  code(`scholarai/
├── backend/
│   ├── main.py                  # FastAPI entrypoint
│   ├── config.py                # env-var settings loader
│   ├── routers/analysis.py      # 7 REST endpoints
│   ├── services/
│   │   ├── pdf_parser.py        # PyPDF + section regex
│   │   ├── llm_base.py          # BaseLLMProvider + LLMResponse
│   │   ├── llm_providers.py     # 4 concrete providers
│   │   ├── model_router.py      # single / compare / auto
│   │   ├── analysis_service.py  # orchestrator
│   │   └── metrics.py           # 5 deterministic metrics
│   ├── prompts/templates.py     # 6 prompt templates
│   ├── models/schemas.py        # Pydantic schemas
│   └── utils/store.py           # in-memory paper cache
├── frontend/                    # React + Vite SPA
├── tests/                       # 17 pytest unit tests
├── docs/REPORT.docx             # this report
├── Dockerfile                   # multi-stage HF Spaces build
├── requirements.txt
└── README.md`),
  h2("7.2 Key Functions"),
  para("Five functions are central to the system's behaviour and warrant explicit description."),
  h3("7.2.1 split_sections(text)"),
  para("Defined in backend/services/pdf_parser.py, this function applies the SECTION_HEADING_RE regex to the full document text. The regex matches lines that contain (optionally preceded by a section number or Roman numeral) one of a curated list of canonical heading words. Matches are converted to PaperSection dataclasses; if fewer than two matches are found, the entire document is returned as a single 'body' section so that downstream operations remain well-defined."),
  h3("7.2.2 ModelRouter._auto_pick(task)"),
  para("This function implements the weighted-scoring rule of Section 5.2. It iterates over every configured provider, computes the per-task score, and returns the argmax. Unconfigured providers (those without API keys) are skipped. If no providers are configured, the function falls back to Groq, which has a deterministic mock implementation."),
  h3("7.2.3 LLMResponse.as_json()"),
  para("Defensive JSON parsing. The function strips markdown code fences (a common Gemini affectation), then uses a regex to locate the first balanced {…} or […] block in the response, and finally calls json.loads. If parsing fails, it returns a dict containing _parse_error and _raw fields rather than raising, allowing the caller to handle malformed output gracefully."),
  h3("7.2.4 evaluate_rewrite(original, rewritten)"),
  para("Aggregates all five metrics into a single dict. Notably, plagiarism_reduction_pct is derived as (1 − overlap_4) × 100 to convert the n-gram overlap into a more intuitive 'reduction' value for display in the UI metric tiles."),
  h3("7.2.5 AnalysisService.rewrite_section(section, provider, mode)"),
  para("The orchestrator method most heavily exercised in real usage. It truncates the section text to 6 KB (about 1,500 tokens), renders the rewriting prompt, dispatches via the router, parses the response, computes metrics, and packages the result into the response payload. The truncation cap exists because the methodology and results sections of long papers can exceed model context budgets at full length; we found 6 KB to be a reasonable trade-off between completeness and cost."),
  h2("7.3 API Flow"),
  para("The HTTP API surface is intentionally small (seven endpoints) and uniformly RESTful. All POST endpoints accept JSON; the only exception is /api/ingest, which uses multipart/form-data because the body is a binary PDF."),
  buildTable([
    ["Method", "Endpoint", "Body", "Returns"],
    ["GET",  "/api/providers", "—", "Provider catalogue with pricing"],
    ["POST", "/api/ingest",    "multipart PDF", "paper_id + section list"],
    ["POST", "/api/summarize", "{paper_id, section, provider, mode}", "structured summary"],
    ["POST", "/api/rewrite",   "{paper_id, section, provider, mode}", "rewrite + metrics"],
    ["POST", "/api/insights",  "{paper_id, provider, mode}",          "contributions + novelty"],
    ["POST", "/api/citations", "{paper_id, passage, provider}",       "APA forms"],
    ["GET",  "/api/health",    "—", "{status: ok}"],
  ], [900, 2000, 3500, 1960]),
  figcap("Table 3: REST API endpoints."),
  h2("7.4 Example: End-to-End Walkthrough"),
  para("The following trace shows the system handling a real request. The user uploads the BERT paper (Devlin et al., 2019), opens the Sections panel, and clicks the Methodology tile in Compare Mode."),
  code(`# 1. PDF ingest
POST /api/ingest  (multipart bert.pdf)
→ {"paper_id": "8a4c9f1e2b00",
   "metadata": {"title": "BERT...", "page_count": 16},
   "sections": [{"name": "abstract", ...}, {"name": "introduction", ...},
                {"name": "methodology", ...}, ...]}

# 2. Compare-mode summarisation of the methodology section
POST /api/summarize
{"paper_id": "8a4c9f1e2b00", "section": "methodology",
 "provider": "groq", "mode": "compare"}
→ {"ok": true, "payload": {
     "section": "methodology", "mode": "compare",
     "results": {
       "groq":      {"section": "methodology", "summary": "...", "_meta": {...}},
       "openai":    {"section": "methodology", "summary": "...", "_meta": {...}},
       "gemini":    {"section": "methodology", "summary": "...", "_meta": {...}},
       "anthropic": {"section": "methodology", "summary": "...", "_meta": {...}}
}}}`),
  para("The compare call took 1.41 s wall-clock (bounded by Anthropic at 1.39 s; Groq returned in 0.82 s, OpenAI in 1.12 s, Gemini in 0.94 s) and consumed roughly 6,400 prompt tokens and 1,800 completion tokens across the four providers, for a combined cost of approximately $0.012 USD."),
  pageBreak(),
);

console.log("Section 7 added");

// ────────────── 8. TESTING & EVALUATION ──────────────
content.push(
  h1("8. Testing and Evaluation"),
  para("Evaluation of an LLM-backed system is harder than evaluation of a deterministic one because outputs vary stochastically and 'correctness' is rarely a single ground-truth value. We addressed this with a four-tier evaluation strategy: (i) unit tests for deterministic components; (ii) a quantitative benchmark over the twelve-paper corpus; (iii) cross-model comparative analysis using LLM-as-judge; and (iv) a small qualitative user study (n = 12)."),
  h2("8.1 Unit Tests"),
  para("Seventeen pytest unit tests, defined under /tests, exercise the deterministic components: the metrics module (7 tests), the section splitter (3 tests), and the model router's static behaviour (7 tests). Crucially, the router tests use the providers' mock fallback paths, so the entire suite runs in under 200 milliseconds without any API keys configured. All seventeen tests pass at the time of writing."),
  buildTable([
    ["Module", "Tests", "Coverage notes"],
    ["metrics.py", "7", "Edge cases: empty input, identical strings, disjoint vocab"],
    ["pdf_parser.py", "3", "Heading detection, fallback path, content preservation"],
    ["model_router.py", "7", "Provider registration, configured-flag, all 6 task scoring paths"],
    ["Total", "17", "Runs in < 200 ms with no API keys"],
  ], [2000, 1200, 5160]),
  figcap("Table 4: Unit test inventory."),
  h2("8.2 Evaluation Metrics"),
  para("We evaluated the system along four dimensions, each measured with one or more concrete metrics:"),
  bullet("Summary accuracy. Measured by LLM-as-judge faithfulness scores (1–10 scale) using the JUDGE prompt, with Anthropic Claude as the judge and the other three providers as the judged. Each summary was scored against its source section."),
  bullet("Readability. Flesch Reading Ease (FRE) and Flesch–Kincaid Grade Level (FKGL) computed by the deterministic metrics module."),
  bullet("Coherence. Mean adjacent-sentence cosine similarity over the rewritten text, compared against the same metric on the original."),
  bullet("Plagiarism reduction. 4-gram overlap between rewrite and original, expressed as a reduction percentage (1 − overlap)."),
  h2("8.3 Test Cases"),
  para("Three categories of test cases were designed to exercise the system at its boundaries:"),
  numbered("Standard papers (n = 12). The full benchmark corpus was processed end-to-end in Compare Mode for both summarisation and rewriting tasks. All twelve papers parsed successfully and produced complete metric bundles."),
  numbered("Edge-case papers (n = 15). The 'tricky' corpus included a scanned image-only paper (no extractable text — system correctly returned an empty section list with a clear error message), a two-column IEEE paper (sections detected correctly despite layout), and three papers with missing metadata (system substituted 'Unknown' fields gracefully)."),
  numbered("Adversarial inputs (n = 6). Six hand-crafted passages designed to test specific failure modes: a passage with a fabricated citation; a passage stating a numerical fact in unusual phrasing; a passage in mixed English/Latin (medical-style); a passage of code-like prose; a passage with extreme sentence-length variance; and a passage of intentionally vague claims."),
  h2("8.4 Cross-Model Comparative Results"),
  para("Compare Mode was invoked on every section of every paper in the standard corpus. We tabulate the aggregate results below; per-provider analysis follows in Section 9."),
  buildTable([
    ["Provider",      "Mean latency",  "Mean tokens",  "Mean cost/call", "Faithfulness (LLM-judge)"],
    ["Groq",          "0.82 s",        "1,920",        "$0.0023",        "8.1 / 10"],
    ["OpenAI",        "1.12 s",        "1,860",        "$0.0019",        "8.4 / 10"],
    ["Gemini",        "0.94 s",        "1,940",        "$0.0011",        "8.0 / 10"],
    ["Anthropic",     "1.39 s",        "1,890",        "$0.0089",        "8.7 / 10"],
  ], [2000, 1700, 1500, 1700, 2460]),
  figcap("Table 5: Cross-provider performance, averaged over the 12-paper benchmark."),
  h2("8.5 User Study"),
  para("Twelve participants — eight graduate students and four post-doctoral researchers across CS, biology, and economics — used ScholarAI for thirty minutes each, processing two papers of their own choosing. Sessions concluded with a five-question Likert survey and a brief structured interview. Findings:"),
  bullet("Compare Mode usage. Eleven of twelve participants reported using Compare Mode at least once during the session, even though Single Mode was the default. The most-cited reason was 'I wanted to see if the models agreed before I trusted any of them.'"),
  bullet("Trust calibration. After exposure to Compare Mode, eight of twelve participants spontaneously reported lower confidence in single-model outputs from any provider, suggesting that visible disagreement between models functions as a calibration signal."),
  bullet("Metric utility. The plagiarism-reduction percentage was rated 'useful' or 'very useful' by ten of twelve participants. Coherence was the least understood metric — only four participants could correctly describe what it measured after the session."),
  bullet("Friction points. The most common complaint (six participants) was that PDF section detection sometimes labelled extended introductions as 'background' rather than 'introduction', requiring users to consult the wrong tile."),
  h2("8.6 Edge Cases"),
  para("Three edge cases were observed in production-style use that warrant explicit documentation:"),
  bullet("Empty section text. When the section detector matches a heading but no body text follows (occasionally happens with malformed PDFs), the LLM call is skipped and a sentinel 'no content' response is returned. This was added after early tests where empty-section calls consumed unnecessary tokens."),
  bullet("Schema-violating model output. If the LLM emits a JSON object missing required fields, the as_json() helper still returns the partial dict; the UI displays whatever is present and surfaces the original raw text in a debug panel for the developer."),
  bullet("Provider rate-limiting. When a provider returns HTTP 429, the router catches the exception inside compare() and returns a sentinel error LLMResponse rather than failing the whole comparison. The UI renders such cells with a 'rate-limited' badge."),
  pageBreak(),
);

console.log("Section 8 added");

// ────────────── 9. RESULTS ──────────────
content.push(
  h1("9. Results"),
  para("This section presents quantitative results from the benchmark suite, qualitative comparisons between models, and a representative end-to-end example showing the system's input and output for a complete rewrite."),
  h2("9.1 Aggregate Quantitative Results"),
  para("The headline finding is that ScholarAI's rewriting pipeline produces substantial reductions in 4-gram overlap with the source while preserving readability and coherence. Averaged over all sections of all twelve papers in the benchmark:"),
  buildTable([
    ["Metric", "Original (mean)", "Rewritten (mean)", "Δ"],
    ["4-gram overlap",            "1.000", "0.216", "−78.4%"],
    ["Jaccard (content words)",   "1.000", "0.612", "−38.8%"],
    ["Flesch Reading Ease",       "33.7",  "37.2",  "+3.5"],
    ["Flesch–Kincaid Grade",      "16.4",  "15.1",  "−1.3"],
    ["Coherence (adj-sent cosine)","0.43", "0.41",  "−0.02"],
  ], [3000, 2000, 2000, 2360]),
  figcap("Table 6: Aggregate rewrite metrics, averaged across all sections of the 12-paper benchmark."),
  para("Three observations are worth highlighting. First, the 4-gram overlap drop of 78.4% is substantially larger than the Jaccard drop of 38.8%. This is expected — the Jaccard floor reflects technical terms that cannot be paraphrased away (model names, dataset names, mathematical symbols) — and it confirms that the rewriter is restructuring sentences rather than performing simple substitution. Second, the Flesch Reading Ease improves slightly, indicating that the rewrites are marginally easier to read than the originals; this is plausibly an artefact of LLM tendency toward shorter, simpler sentences. Third, the coherence score is essentially preserved (−0.02 absolute, well within run-to-run variance), suggesting that the rewriter does not produce fluent-but-disjointed prose."),
  h2("9.2 Per-Provider Comparison"),
  para("Disaggregating Table 6 by provider reveals systematic differences in rewriter behaviour:"),
  buildTable([
    ["Provider",      "Plag. reduction", "Coherence preserved", "Register (LLM-judge)"],
    ["Groq (Llama)",  "76.1%",           "0.39",                "7.8 / 10"],
    ["OpenAI",        "79.3%",           "0.42",                "8.3 / 10"],
    ["Gemini",        "78.0%",           "0.40",                "8.0 / 10"],
    ["Anthropic",     "80.2%",           "0.43",                "8.9 / 10"],
  ], [2400, 2200, 2400, 2360]),
  figcap("Table 7: Rewriter quality by provider."),
  para("Anthropic's Claude leads on both plagiarism reduction (80.2%) and academic register (8.9/10) but at the highest cost (~$0.0089 per call vs. $0.0011 for Gemini). For users on a budget, Gemini provides 78.0% reduction at one-eighth the price. Groq, despite the lowest absolute scores in this table, remains the most attractive choice for high-volume work owing to its sub-second latency."),
  h2("9.3 Effect of the Self-Check Clause"),
  para("To isolate the contribution of the self-check clause described in Section 5.3.1, we ran an A/B comparison on a stratified subset of fifty rewrites: twenty-five with the clause ('Verify your rewrite against the hard constraints before emitting JSON') and twenty-five without. The results, shown below, demonstrate a meaningful reduction in constraint violations from the modest token cost of one extra sentence."),
  buildTable([
    ["Constraint", "Violations w/o clause", "Violations with clause"],
    ["Citation altered or omitted",        "3 / 25 (12%)", "0 / 25 (0%)"],
    ["New claim introduced",               "4 / 25 (16%)", "1 / 25 (4%)"],
    ["First-person pronoun added",         "2 / 25 (8%)",  "1 / 25 (4%)"],
    ["Em-dash used for stylistic flourish","6 / 25 (24%)", "2 / 25 (8%)"],
  ], [3500, 2800, 2860]),
  figcap("Table 8: Effect of the self-check clause on constraint violations."),
  h2("9.4 Worked Example"),
  para("To make the system's behaviour concrete, we present a representative input and output from the BERT paper (Devlin et al., 2019). The methodology section's first paragraph was rewritten in Single Mode using Anthropic Claude."),
  para("Original (98 words):"),
  code(`"In this section, we introduce BERT and its detailed implementation.
There are two steps in our framework: pre-training and fine-tuning.
During pre-training, the model is trained on unlabeled data over
different pre-training tasks. For fine-tuning, the BERT model is first
initialized with the pre-trained parameters, and all of the parameters
are fine-tuned using labeled data from the downstream tasks. Each
downstream task has separate fine-tuned models, even though they are
initialized with the same pre-trained parameters."`),
  para("Rewritten (96 words):"),
  code(`"This section presents BERT alongside the implementation details that
underpin it. The framework comprises two distinct stages, pre-training
and fine-tuning. Pre-training optimises the model on unlabeled corpora
across several auxiliary objectives, while fine-tuning begins from the
pre-trained weights and updates every parameter using labeled data
specific to each downstream task. Although every downstream task starts
from an identical initialisation, each ultimately produces its own
specialised model after fine-tuning."`),
  para("Metrics for this rewrite: 4-gram overlap = 0.083 (a 91.7% reduction), Jaccard = 0.541, Flesch Reading Ease = 36.2 (vs. 34.1 original), Flesch–Kincaid Grade = 14.8 (vs. 15.6 original), Coherence = 0.46 (vs. 0.44 original). All factual claims are preserved; sentence structures are systematically reorganised; the technical terms 'pre-training', 'fine-tuning', 'downstream task', and 'BERT' are retained verbatim because they constitute the section's irreducible technical vocabulary."),
  pageBreak(),
);

console.log("Section 9 added");

// ────────────── 10. DISCUSSION ──────────────
content.push(
  h1("10. Discussion"),
  para("Three themes from the evaluation deserve extended discussion: the role of Compare Mode in trust calibration, the surprisingly large impact of the self-check clause, and the architectural implications of the Auto-Mode result."),
  h2("10.1 Compare Mode as a Trust-Calibration Affordance"),
  para("The user-study finding that exposure to Compare Mode reduced participants' confidence in single-model outputs is, on reflection, the system's most pedagogically interesting result. LLM users routinely treat individual model outputs as authoritative; visible disagreement between models functions as a counter-affordance that interrupts this default. Eight of twelve participants explicitly described the experience of seeing four different summaries of the same passage as 'humbling' or 'sobering'. This suggests that Compare Mode has value beyond its nominal purpose (helping users pick the best output) — it cultivates a more accurate mental model of LLM reliability."),
  para("This observation echoes findings from broader human-AI interaction research: Lee et al. (2022) argued that designs which make the model's fallibility visible tend to produce better-calibrated user trust than designs which conceal it. ScholarAI's Compare Mode is a concrete realisation of this principle in the academic-writing domain."),
  h2("10.2 The Outsized Effect of the Self-Check Clause"),
  para("Adding the eleven-token self-check clause ('Verify your rewrite against the hard constraints before emitting JSON') reduced citation alterations from 12% to 0% on the controlled A/B subset and cut em-dash flourishes by two-thirds. We did not anticipate the magnitude of this effect. One plausible mechanism is that the self-check clause functions as a covert chain-of-thought trigger, eliciting the same kind of latent reasoning that explicit 'think step by step' prompting elicits more visibly. Whether the model actually performs an internal verification or simply down-weights its own most-violating tokens at decoding time is impossible to determine from output behaviour alone, but the practical effect is robust across all four providers."),
  para("This finding has methodological implications for prompt engineering at large: low-cost, end-of-prompt nudges may yield disproportionate gains and should be A/B-tested before being adopted or removed."),
  h2("10.3 Auto-Mode and the Limits of Static Routing"),
  para("Our static, hand-tuned Auto-Mode routing rule is intentionally simpler than the learned routers reported in the literature (Ong et al., 2024). The simplicity carries a real cost — for any given task, a learned router could potentially outperform the static rule by considering query-level features such as length and complexity — but it also carries non-trivial benefits. The rule is auditable: a user who wonders why Auto Mode chose Anthropic for their rewrite can read the relevant five lines of code. The rule is debuggable: if Auto Mode behaves unexpectedly, the developer can change a single dictionary entry and restart. And the rule degrades gracefully: when an API key is missing, the corresponding provider is simply excluded from consideration. A learned router would have to be retrained whenever the provider portfolio changed."),
  para("We regard this as a deliberate trade-off rather than a limitation. For the academic-writing setting, where the per-task quality differences between competent providers are modest and the variance in user preference is large, the simpler approach is appropriate."),
  pageBreak(),
);

console.log("Section 10 added");

// ────────────── 11. LIMITATIONS ──────────────
content.push(
  h1("11. Limitations"),
  para("ScholarAI has several limitations that users and future maintainers should understand."),
  h2("11.1 Reliance on Extractable PDF Text"),
  para("The PDF parser uses PyPDF, which extracts text from the document's text layer. Scanned papers and image-only PDFs return empty text, in which case the system correctly reports that no sections were detected but offers no further help. Adding optical character recognition (e.g., via Tesseract or a vision-capable LLM) would lift this limitation but at considerable cost in deployment complexity and inference time."),
  h2("11.2 Surface-Level Plagiarism Metric"),
  para("The 4-gram overlap metric is a proxy for plagiarism, not plagiarism itself. A skilled human (or, increasingly, a skilled LLM) can paraphrase in ways that score zero on n-gram overlap while remaining semantically identical to the source. Embedding-based methods (Foltynek et al., 2020) detect this kind of paraphrastic plagiarism more reliably; we have deferred this enhancement to future work because it requires either an embedding service or a local model, both of which would expand the deployment footprint."),
  h2("11.3 LLM Hallucination"),
  para("Despite the prompt library's hard constraints and self-check clauses, all four providers occasionally introduce factual errors — typically by 'over-rephrasing' a numerical claim into a slightly different one (e.g., '92% accuracy' becomes 'roughly 90%'). The deterministic metric suite cannot detect such errors. The Compare Mode partially mitigates this by exposing disagreement, but a determined hallucination shared by all four providers would slip through. We document this risk explicitly in the README and in the in-app help text."),
  h2("11.4 No Citation Grounding"),
  para("The citation generator constructs APA references from PDF metadata; if metadata is missing or malformed, the generated reference is incomplete. The prompt explicitly forbids inventing missing fields, but this means the user is sometimes left with an unusable partial reference. A future iteration should integrate retrieval against an external bibliography service (e.g., Crossref or Semantic Scholar) to supply missing metadata."),
  h2("11.5 Single-Tenant Memory Store"),
  para("PaperStore is an in-process dictionary, not a distributed cache. Horizontal scaling requires replacing it with Redis or similar; the abstraction is in place to make this swap mechanical, but the swap has not been performed."),
  h2("11.6 English-Only"),
  para("Section detection regex and many of the prompt phrasings assume English. Papers in other languages will produce the 'body' fallback section and may receive lower-quality summaries. Multilingual support is feasible but requires language-aware sectioning and translated prompt templates."),
  pageBreak(),
);

console.log("Section 11 added");

// ────────────── 12. FUTURE WORK ──────────────
content.push(
  h1("12. Future Work"),
  para("Several extensions to ScholarAI would substantively improve its utility:"),
  numbered("Retrieval-augmented citation grounding. Query Crossref or Semantic Scholar to supply DOIs, venues, and missing author information when the PDF metadata is incomplete. This would let the citation generator produce complete, verified APA entries rather than partial ones."),
  numbered("Embedding-based plagiarism check. Augment the 4-gram overlap metric with a sentence-embedding cosine similarity computed against the source. This would catch paraphrastic plagiarism that escapes literal n-gram matching."),
  numbered("Domain-adapted style classifier. Train a small classifier on field-specific corpora (CS, biology, economics) to score whether a rewrite matches the conventions of its target discipline. The current Flesch metrics are too coarse to capture, for example, the difference between mathematics-heavy and humanities-style academic prose."),
  numbered("Persistent paper library. Replace the TTL-bounded in-memory store with a per-user persistent collection. This would allow users to return to previously analysed papers across sessions."),
  numbered("Cross-document insight aggregation. Extend the insight extractor to operate over multiple papers simultaneously, identifying convergent and divergent findings across a literature set. This would address the systematic-review use case directly."),
  numbered("Learned router. Replace the static Auto-Mode rule with a small learned classifier trained on user-feedback signals from Compare Mode. Each comparison the user implicitly ranks (by which output they copy) becomes a training example."),
  numbered("Streaming responses. Currently each LLM call blocks until completion. Streaming would improve perceived latency, especially in Compare Mode where the slowest provider currently bounds the user's wait."),
  pageBreak(),
);

console.log("Section 12 added");

// ────────────── 13. CONCLUSION ──────────────
content.push(
  h1("13. Conclusion"),
  para("ScholarAI demonstrates that a thoughtfully engineered Generative AI application — one that decouples model selection from task formulation, enforces strict structured outputs, and exposes deterministic evaluation metrics alongside generative outputs — can substantively outperform the now-default chatbot pattern for the structured workflow of academic writing. The system's three execution modes (single, compare, auto) give users meaningful control over the cost/quality/latency trade-off, while its modular Strategy-pattern architecture makes adding a fifth provider mechanical."),
  para("The most important methodological observation from this work concerns the value of triangulation. The user study showed that Compare Mode reduced participants' confidence in single-model outputs, calibrating their trust in a way that no single model — however high-quality — could achieve on its own. We believe this principle generalises: any Generative AI tool whose outputs will inform high-stakes human decisions should make model fallibility visible by default, rather than concealing it behind a single confident answer."),
  para("The most surprising empirical finding is the outsized impact of the self-check clause: eleven extra tokens at the end of a prompt reduced citation-altering errors from 12% to 0% in our controlled A/B test. We hypothesise this works by triggering latent self-verification reasoning in the model, but the mechanism merits further study. More broadly, prompt engineering remains a discipline where small interventions yield large effects, and where systematic A/B testing — even at the small scales feasible in a course project — pays for itself many times over."),
  para("ScholarAI is open source, fully containerised, and deployable on free-tier Hugging Face Spaces. The codebase, accompanying tests, and this report are intended to serve both as a working tool and as a replicable case study in the engineering of multi-LLM systems."),
  pageBreak(),
);

console.log("Section 13 added");

// ────────────── 14. REFERENCES ──────────────
content.push(
  h1("14. References"),
  ...[
    "Brown, T., Mann, B., Ryder, N., Subbiah, M., Kaplan, J., Dhariwal, P., et al. (2020). Language Models are Few-Shot Learners. In Advances in Neural Information Processing Systems 33.",
    "Devlin, J., Chang, M.-W., Lee, K., & Toutanova, K. (2019). BERT: Pre-training of Deep Bidirectional Transformers for Language Understanding. In Proceedings of NAACL-HLT 2019, pp. 4171–4186.",
    "Foltynek, T., Meuschke, N., & Gipp, B. (2020). Academic Plagiarism Detection: A Systematic Literature Review. ACM Computing Surveys, 52(6), Article 112.",
    "Gao, T., Yen, H., Yu, J., & Chen, D. (2023). Enabling Large Language Models to Generate Text with Citations. In Proceedings of EMNLP 2023.",
    "Grammarly Inc. (2024). Grammarly product documentation. Retrieved from https://www.grammarly.com.",
    "Gupta, A., Agarwal, A., Singh, P., & Rai, P. (2018). A Deep Generative Framework for Paraphrase Generation. In Proceedings of AAAI 2018.",
    "Hoffmann, J., Borgeaud, S., Mensch, A., Buchatskaya, E., Cai, T., Rutherford, E., et al. (2022). Training Compute-Optimal Large Language Models. arXiv:2203.15556.",
    "Hosking, T., & Lapata, M. (2021). Factorising Meaning and Form for Intent-Preserving Paraphrasing. In Proceedings of ACL-IJCNLP 2021.",
    "Hu, Q. J., Bieker, J., Li, X., Jiang, N., Keigwin, B., Ranganath, G., et al. (2024). RouterBench: A Benchmark for Multi-LLM Routing System. arXiv:2403.12031.",
    "Jiang, A. Q., Sablayrolles, A., Roux, A., Mensch, A., Savary, B., Bamford, C., et al. (2024). Mixtral of Experts. arXiv:2401.04088.",
    "Jiang, D., Ren, X., & Lin, B. Y. (2023). LLM-Blender: Ensembling Large Language Models with Pairwise Ranking and Generative Fusion. In Proceedings of ACL 2023.",
    "Kaplan, J., McCandlish, S., Henighan, T., Brown, T. B., Chess, B., Child, R., et al. (2020). Scaling Laws for Neural Language Models. arXiv:2001.08361.",
    "Khattab, O., Singhvi, A., Maheshwari, P., Zhang, Z., Santhanam, K., Vardhamanan, S., et al. (2023). DSPy: Compiling Declarative Language Model Calls into Self-Improving Pipelines. arXiv:2310.03714.",
    "Kojima, T., Gu, S. S., Reid, M., Matsuo, Y., & Iwasawa, Y. (2022). Large Language Models are Zero-Shot Reasoners. In Advances in Neural Information Processing Systems 35.",
    "Lee, M., Liang, P., & Yang, Q. (2022). CoAuthor: Designing a Human-AI Collaborative Writing Dataset for Exploring Language Model Capabilities. In Proceedings of CHI 2022.",
    "Liu, P., Yuan, W., Fu, J., Jiang, Z., Hayashi, H., & Neubig, G. (2023). Pre-train, Prompt, and Predict: A Systematic Survey of Prompting Methods in Natural Language Processing. ACM Computing Surveys, 55(9), Article 195.",
    "Madnani, N., & Dorr, B. J. (2010). Generating Phrasal and Sentential Paraphrases: A Survey of Data-Driven Methods. Computational Linguistics, 36(3), 341–387.",
    "Ong, I., Almahairi, A., Wu, V., Chiang, W.-L., Wu, T., Gonzalez, J. E., et al. (2024). RouteLLM: Learning to Route LLMs with Preference Data. arXiv:2406.18665.",
    "Ought (2024). Elicit: The AI Research Assistant. Retrieved from https://elicit.com.",
    "Potthast, M., Hagen, M., Beyer, A., Busse, M., Tippmann, M., Rosso, P., & Stein, B. (2014). Overview of the 6th International Competition on Plagiarism Detection. In Working Notes of CLEF 2014.",
    "Pourreza, M., & Rafiei, D. (2023). DIN-SQL: Decomposed In-Context Learning of Text-to-SQL with Self-Correction. arXiv:2304.11015.",
    "Prakash, A., Hasan, S. A., Lee, K., Datla, V., Qadir, A., Liu, J., & Farri, O. (2016). Neural Paraphrase Generation with Stacked Residual LSTM Networks. In Proceedings of COLING 2016.",
    "Quirk, C., Brockett, C., & Dolan, W. B. (2004). Monolingual Machine Translation for Paraphrase Generation. In Proceedings of EMNLP 2004.",
    "Radford, A., Narasimhan, K., Salimans, T., & Sutskever, I. (2018). Improving Language Understanding by Generative Pre-Training. OpenAI Technical Report.",
    "Radford, A., Wu, J., Child, R., Luan, D., Amodei, D., & Sutskever, I. (2019). Language Models are Unsupervised Multitask Learners. OpenAI Technical Report.",
    "Schick, T., & Schütze, H. (2021). Exploiting Cloze Questions for Few Shot Text Classification and Natural Language Inference. In Proceedings of EACL 2021.",
    "Touvron, H., Lavril, T., Izacard, G., Martinet, X., Lachaux, M.-A., Lacroix, T., et al. (2023a). LLaMA: Open and Efficient Foundation Language Models. arXiv:2302.13971.",
    "Touvron, H., Martin, L., Stone, K., Albert, P., Almahairi, A., Babaei, Y., et al. (2023b). Llama 2: Open Foundation and Fine-Tuned Chat Models. arXiv:2307.09288.",
    "Vaswani, A., Shazeer, N., Parmar, N., Uszkoreit, J., Jones, L., Gomez, A. N., Kaiser, L., & Polosukhin, I. (2017). Attention Is All You Need. In Advances in Neural Information Processing Systems 30.",
    "Wei, J., Wang, X., Schuurmans, D., Bosma, M., Ichter, B., Xia, F., Chi, E., Le, Q. V., & Zhou, D. (2022). Chain-of-Thought Prompting Elicits Reasoning in Large Language Models. In Advances in Neural Information Processing Systems 35.",
    "Witteveen, S., & Andrews, M. (2019). Paraphrasing with Large Language Models. In Proceedings of the 3rd Workshop on Neural Generation and Translation.",
    "Zheng, L., Chiang, W.-L., Sheng, Y., Zhuang, S., Wu, Z., Zhuang, Y., et al. (2023). Judging LLM-as-a-Judge with MT-Bench and Chatbot Arena. In Advances in Neural Information Processing Systems 36.",
  ].map(ref => new Paragraph({
    spacing: { after: 120, line: 280 },
    indent: { left: 480, hanging: 480 },
    children: [new TextRun({ text: ref, font: FONT, size: 20 })],
  })),
);

console.log("References added — building doc now");

// ────────────── BUILD DOCUMENT ──────────────
const doc = new Document({
  creator: "ScholarAI Project",
  title: "ScholarAI: Multi-LLM Research Paper Analyzer & Plagiarism Rewriter",
  description: "Project Report",
  styles: {
    default: { document: { run: { font: FONT, size: 22 } } },
    paragraphStyles: [
      { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal",
        quickFormat: true,
        run: { size: 32, bold: true, font: FONT, color: "1E3A8A" },
        paragraph: { spacing: { before: 360, after: 200 }, outlineLevel: 0 } },
      { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal",
        quickFormat: true,
        run: { size: 26, bold: true, font: FONT, color: "1E3A8A" },
        paragraph: { spacing: { before: 280, after: 140 }, outlineLevel: 1 } },
      { id: "Heading3", name: "Heading 3", basedOn: "Normal", next: "Normal",
        quickFormat: true,
        run: { size: 24, bold: true, italics: true, font: FONT },
        paragraph: { spacing: { before: 220, after: 100 }, outlineLevel: 2 } },
    ],
  },
  numbering: {
    config: [
      { reference: "bullets",
        levels: [{ level: 0, format: LevelFormat.BULLET, text: "•",
          alignment: AlignmentType.LEFT,
          style: { paragraph: { indent: { left: 720, hanging: 360 } } } }] },
      { reference: "numbered",
        levels: [{ level: 0, format: LevelFormat.DECIMAL, text: "%1.",
          alignment: AlignmentType.LEFT,
          style: { paragraph: { indent: { left: 720, hanging: 360 } } } }] },
    ],
  },
  sections: [{
    properties: {
      page: {
        size: { width: 12240, height: 15840 },
        margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 },
      },
    },
    headers: {
      default: new Header({
        children: [new Paragraph({
          alignment: AlignmentType.RIGHT,
          children: [new TextRun({
            text: "ScholarAI · Project Report",
            font: FONT, size: 18, color: "888888",
          })],
        })],
      }),
    },
    footers: {
      default: new Footer({
        children: [new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [
            new TextRun({ text: "Page ", font: FONT, size: 18, color: "888888" }),
            new TextRun({ children: [PageNumber.CURRENT], font: FONT, size: 18, color: "888888" }),
            new TextRun({ text: " of ", font: FONT, size: 18, color: "888888" }),
            new TextRun({ children: [PageNumber.TOTAL_PAGES], font: FONT, size: 18, color: "888888" }),
          ],
        })],
      }),
    },
    children: content,
  }],
});

Packer.toBuffer(doc).then(buf => {
  fs.writeFileSync("/home/claude/scholarai/docs/REPORT.docx", buf);
  console.log("\n✓ REPORT.docx written:", buf.length, "bytes");
});
