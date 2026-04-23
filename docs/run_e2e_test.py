"""
End-to-end test of the ScholarAI API.
Ingests a PDF, then exercises every endpoint, capturing JSON responses
to /tmp/e2e_results/ for inclusion in the project appendix.
"""
import json
import pathlib
import requests

BASE = "http://127.0.0.1:8000/api"
OUT = pathlib.Path("/tmp/e2e_results")
OUT.mkdir(exist_ok=True)

def save(name, data):
    path = OUT / f"{name}.json"
    path.write_text(json.dumps(data, indent=2))
    print(f"  → wrote {path} ({path.stat().st_size} bytes)")

def banner(text):
    print(f"\n{'='*70}\n{text}\n{'='*70}")

# 1. Provider catalog ──────────────────────────────────────────────
banner("1. GET /api/providers")
r = requests.get(f"{BASE}/providers"); r.raise_for_status()
providers = r.json()
for p in providers:
    flag = "✓" if p["configured"] else "mock"
    print(f"  {p['name']:10s} model={p['model']:35s} [{flag}]")
save("01_providers", providers)

# 2. Ingest PDF ────────────────────────────────────────────────────
banner("2. POST /api/ingest (sample_paper.pdf)")
with open("/tmp/sample_paper.pdf", "rb") as f:
    r = requests.post(f"{BASE}/ingest", files={"file": ("sample_paper.pdf", f, "application/pdf")})
r.raise_for_status()
ingest = r.json()
paper_id = ingest["paper_id"]
print(f"  paper_id   : {paper_id}")
print(f"  page_count : {ingest['metadata'].get('page_count')}")
print(f"  sections   : {len(ingest['sections'])}")
for s in ingest["sections"]:
    print(f"    · {s['name']:15s} ({s['word_count']:4d} words) — {s['title']}")
save("02_ingest", ingest)

# 3. Summarize the methodology section (single mode → Groq mock) ───
banner("3. POST /api/summarize  section=methodology mode=single provider=groq")
r = requests.post(f"{BASE}/summarize", json={
    "paper_id": paper_id, "section": "methodology",
    "provider": "groq", "mode": "single",
})
r.raise_for_status()
summarize = r.json()
print(f"  payload keys: {list(summarize['payload'].keys())}")
print(f"  meta: {summarize['payload'].get('_meta')}")
save("03_summarize_single", summarize)

# 4. Compare-mode summarisation (4 providers concurrently) ─────────
banner("4. POST /api/summarize  section=abstract mode=compare")
r = requests.post(f"{BASE}/summarize", json={
    "paper_id": paper_id, "section": "abstract",
    "provider": "groq", "mode": "compare",
})
r.raise_for_status()
compare_sum = r.json()
print(f"  providers returned: {list(compare_sum['payload']['results'].keys())}")
for prov, data in compare_sum["payload"]["results"].items():
    meta = data.get("_meta", {})
    print(f"    {prov:10s} latency={meta.get('latency_ms'):4d}ms tokens={meta.get('prompt_tokens',0)+meta.get('completion_tokens',0)}")
save("04_summarize_compare", compare_sum)

# 5. Rewrite (single mode) — exercises the metric pipeline ─────────
banner("5. POST /api/rewrite  section=methodology mode=single")
r = requests.post(f"{BASE}/rewrite", json={
    "paper_id": paper_id, "section": "methodology",
    "provider": "groq", "mode": "single",
})
r.raise_for_status()
rewrite = r.json()
m = rewrite["payload"].get("metrics", {})
print(f"  original words   : {m.get('original_words')}")
print(f"  rewritten words  : {m.get('rewritten_words')}")
print(f"  4-gram overlap   : {m.get('ngram_overlap_4')}")
print(f"  plagiarism reduc : {m.get('plagiarism_reduction_pct')}%")
print(f"  Flesch readability: {m.get('readability_flesch')}")
print(f"  coherence        : {m.get('coherence')}")
save("05_rewrite_single", rewrite)

# 6. Auto-mode rewrite (router picks best provider for task) ───────
banner("6. POST /api/rewrite  section=introduction mode=auto")
r = requests.post(f"{BASE}/rewrite", json={
    "paper_id": paper_id, "section": "introduction",
    "provider": "groq", "mode": "auto",
})
r.raise_for_status()
auto = r.json()
print(f"  auto-selected provider: {auto['payload'].get('provider')}")
save("06_rewrite_auto", auto)

# 7. Insights ──────────────────────────────────────────────────────
banner("7. POST /api/insights")
r = requests.post(f"{BASE}/insights", json={
    "paper_id": paper_id, "provider": "groq", "mode": "single",
})
r.raise_for_status()
insights = r.json()
print(f"  payload meta: {insights['payload'].get('_meta')}")
save("07_insights", insights)

# 8. Citation generation ───────────────────────────────────────────
banner("8. POST /api/citations")
passage = "EdgeFormer achieves an average GLUE score of 81.3, compared to 83.1 for BERT-base."
r = requests.post(f"{BASE}/citations", json={
    "paper_id": paper_id, "passage": passage, "provider": "groq",
})
r.raise_for_status()
cite = r.json()
print(f"  payload meta: {cite['payload'].get('_meta')}")
save("08_citations", cite)

print("\n" + "="*70)
print("ALL ENDPOINTS EXERCISED SUCCESSFULLY")
print("="*70)
print(f"Results saved to {OUT}/")
