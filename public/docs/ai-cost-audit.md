# Glass AI — AI Cost Audit

**Generated:** 2026-03-12  
**Project:** Glass AI (dom-navigator-buddy)  
**Total AI-calling functions:** 19 (across 16 edge function files)  
**Total AI call sites:** ~24

---

## Gateway URLs Detected

| URL | Count | Notes |
|-----|-------|-------|
| `ai.gateway.lovable.dev` | 21 call sites | ✅ Current gateway |
| `api.lovable.dev` | 3 call sites | ⚠️ Legacy URL (calendar-context, index-files, ingest-email) |

> **Action:** Migrate the 3 legacy `api.lovable.dev` calls to `ai.gateway.lovable.dev`.

---

## Full Inventory

| # | Function | Model | Tier | AI Calls | Trigger | Output | Notes |
|---|----------|-------|------|----------|---------|--------|-------|
| 1 | `agent-run` | Dynamic routing (lite/flash/pro) | Mixed | 4 (plan, cognitive, eval, refine) | Manual | User-facing | Smart model routing based on task complexity ✅ |
| 2 | `plan-steps` | `gemini-3-flash-preview` | Flash | 2 (generate + Perplexity enrichment) | Manual | User-facing | Powers coaching step generation |
| 3 | `chat` | `gemini-3-flash-preview` | Flash | 1 | Manual | User-facing | Main chat interface |
| 4 | `daily-report` | `gemini-3-flash-preview` | Flash | 1 | Manual | User-facing | On-demand daily report |
| 5 | `generate-tour` | `gemini-3-flash-preview` | Flash | 1 | Manual | External (widget) | Tour step generation |
| 6 | `daily-synthesis` | `gemini-2.5-flash` | Flash | 3 (3 agents + 1 synthesis) | Scheduled/Manual | User-facing | Multi-agent daily briefing |
| 7 | `extract-entities` | `gemini-2.5-flash` | Flash | 1 | Event | Internal | NER extraction from page content |
| 8 | `ingest-email` | `gemini-2.5-flash` | Flash | 1 | Event | Internal | Email → structured entities |
| 9 | `index-files` | `gemini-2.5-flash` | Flash | 1 | Event | Internal | Local file indexing |
| 10 | `analyze-screenshot` | `gemini-2.5-flash` | Flash | 1 | Event (polling) | User-facing | Screenshot analysis (vision) |
| 11 | `validate-guidance` | `gemini-2.5-flash-lite` | Lite | 3 (parallel agents) | Event | Internal | 3-agent watchdog consensus |
| 12 | `predict-intents` | `gemini-2.5-flash-lite` | Lite | 1 | Event | Internal | Intent prediction |
| 13 | `semantic-search` | `gemini-2.5-flash-lite` | Lite | 2 (query expansion + summary) | Manual | User-facing | Search with AI summary |
| 14 | `populate-form` | `gemini-2.5-flash-lite` | Lite | 1 | Event | Internal | Form field classification |
| 15 | `redact-pii` | `gemini-2.5-flash-lite` | Lite | 1 | Event | Internal | PII/PHI detection |
| 16 | `calendar-context` | `gemini-2.5-flash-lite` | Lite | 1 | Event | Internal | Meeting prep context |
| 17 | `summarize-memory` | `gemini-2.5-flash-lite` | Lite | N (per domain batch) | Scheduled | Internal | Memory compression |
| 18 | `scheduled-daily-reports` | `gemini-2.5-flash-lite` | Lite | N (per user) | Scheduled | User-facing | Batch daily reports |
| 19 | `campaign-runner` | `gemini-2.5-flash-lite` | Lite | N (per contact) | Event | External (email) | Cold email personalization |

---

## Optimization Analysis

### 🔴 Wasteful — Immediate action recommended

| Function | Issue | Current Model | Recommendation | Est. Savings |
|----------|-------|---------------|----------------|--------------|
| `daily-synthesis` | 4 AI calls per run (3 parallel agents + 1 synthesis), all using `gemini-2.5-flash` | Flash (×4) | Downgrade agents to **Flash-Lite**, keep synthesis at Flash. Add early-return if no sessions today. | ~60% per run |
| `validate-guidance` | 3 parallel AI calls per guidance step | Lite (×3) | Already Lite ✅, but add **skip logic**: if step is simple (e.g., "click button"), skip consensus entirely. Could eliminate 50%+ of calls. | ~50% of calls |
| `ingest-email` | Uses `gemini-2.5-flash` for structured extraction | Flash | Downgrade to **Flash-Lite** — structured JSON extraction is a classification task. | ~40% per call |
| `index-files` | Uses `gemini-2.5-flash` for file summarization | Flash | Downgrade to **Flash-Lite** — summarization of truncated content doesn't need Flash. | ~40% per call |
| `extract-entities` | Uses `gemini-2.5-flash` for NER | Flash | Downgrade to **Flash-Lite** — NER/extraction is well within Lite capability. | ~40% per call |

### 🟡 Medium — Worth optimizing

| Function | Issue | Current Model | Recommendation | Est. Savings |
|----------|-------|---------------|----------------|--------------|
| `daily-report` | Uses `gemini-3-flash-preview` (latest preview) | Flash | Downgrade to `gemini-2.5-flash` — report generation doesn't need bleeding-edge model. | ~20% per call |
| `generate-tour` | Uses `gemini-3-flash-preview` | Flash | Downgrade to `gemini-2.5-flash-lite` — tour steps are structured output from page content. | ~50% per call |
| `analyze-screenshot` | Uses `gemini-2.5-flash` with vision | Flash | Keep Flash (vision requires it), but ensure **polling is OFF by default** and interval ≥ 30s. Already documented in credits-saving mode. | Guard exists ✅ |
| `plan-steps` | Uses `gemini-3-flash-preview` + Perplexity enrichment | Flash | Keep Flash for quality. Add **caching** for identical URLs within 24h to skip redundant calls. | Variable |
| `semantic-search` | 2 AI calls (query expansion + result summary) | Lite | Already optimal model. Add **skip summary** if <3 results. | Minor |
| Legacy URL migration | 3 functions use old `api.lovable.dev` | — | Update to `ai.gateway.lovable.dev` in `calendar-context`, `index-files`, `ingest-email`. No cost impact but ensures routing consistency. | — |

### 🟢 Justified — No changes needed

| Function | Model | Justification |
|----------|-------|---------------|
| `agent-run` | Dynamic (lite/flash/pro) | Smart routing already optimizes by complexity ✅ |
| `chat` | `gemini-3-flash-preview` | User-facing conversational AI needs quality ✅ |
| `predict-intents` | Flash-Lite | Cheapest tier, classification task ✅ |
| `populate-form` | Flash-Lite | Cheapest tier, classification task ✅ |
| `redact-pii` | Flash-Lite | Cheapest tier, detection task ✅ |
| `calendar-context` | Flash-Lite | Cheapest tier, simple extraction ✅ |
| `summarize-memory` | Flash-Lite | Cheapest tier, batch summarization ✅ |
| `scheduled-daily-reports` | Flash-Lite | Cheapest tier, batch generation ✅ |
| `campaign-runner` | Flash-Lite | Cheapest tier, one-liner generation ✅ |

---

## Tiering Policy

| Task Type | Recommended Model | Examples |
|-----------|-------------------|----------|
| Classification / extraction / NER | `gemini-2.5-flash-lite` | predict-intents, populate-form, redact-pii, extract-entities, ingest-email |
| Summarization / structured output | `gemini-2.5-flash-lite` | summarize-memory, index-files, calendar-context |
| Multi-step reasoning / coaching | `gemini-2.5-flash` or `gemini-3-flash-preview` | plan-steps, daily-report, chat |
| Vision / multimodal | `gemini-2.5-flash` (minimum) | analyze-screenshot |
| Complex agentic planning | Dynamic routing (lite → flash → pro) | agent-run |

---

## Estimated Monthly Savings

Assuming ~500 daily active calls across all functions:

| Change | Est. Credit Reduction |
|--------|----------------------|
| Downgrade `daily-synthesis` agents to Lite | 15-20% |
| Downgrade `ingest-email`, `index-files`, `extract-entities` to Lite | 10-15% |
| Skip `validate-guidance` on simple steps | 10-15% |
| Downgrade `generate-tour` to Lite | 2-5% |
| Cache `plan-steps` for repeated URLs | 5-10% |
| **Total estimated reduction** | **~35-50%** |

---

## Action Items

1. **Immediate:** Downgrade 3 Flash functions to Flash-Lite (ingest-email, index-files, extract-entities)
2. **Immediate:** Add early-return to `daily-synthesis` when no sessions exist
3. **Immediate:** Migrate 3 legacy `api.lovable.dev` URLs to `ai.gateway.lovable.dev`
4. **Short-term:** Add skip logic to `validate-guidance` for trivial steps
5. **Short-term:** Add 24h URL caching to `plan-steps`
6. **Monitor:** Track `analyze-screenshot` polling frequency in production
