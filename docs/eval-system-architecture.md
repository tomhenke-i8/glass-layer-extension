# Glass AI — Eval System Architecture

> **Purpose:** A native, dogfooded evaluation harness inside Glass AI that scores agent output quality, catches regressions before users do, and produces externally-credible quality metrics that double as marketing.

## Why this exists

The architectural audit (Cursor + Lovable) catches **"does the code work."**
Evals catch **"does the output meet the quality bar."** Without them, every prompt or model tweak is a coin flip — fix one thing, silently break three.

Eval scores also become a **trust artifact**: enterprise buyers screenshot "94% accuracy on internal benchmark" the way they screenshot SOC 2 badges.

---

## Phased rollout

| Phase | When | What | Effort |
|---|---|---|---|
| **0 — Manual baseline** | Today | Use `glass-ai-eval-scenarios-v1.xlsx`. Run 20 scenarios by hand, record Pass/Partial/Fail. | 2 hrs |
| **1 — Native scenario library** | This week | `/admin/evals` page with scenario CRUD, manual run + record results in DB. | ~3 hrs build |
| **2 — Auto-graded runs** | Next week | Edge function executes the actual agent path + LLM-as-judge scores output. One-click "Run all". | ~4 hrs build |
| **3 — Pre-release gate** | Month 2 | Eval suite runs on every meaningful change. Pass rate <85% blocks publish. | ~1 hr build |
| **4 — Public benchmark page** | Month 3 | `/quality` route renders current scores from DB. Marketing/sales use this. | ~1 hr build |

---

## Phase 1 — Data model

### `eval_scenarios`
Curated test cases. Seeded from the v1 spreadsheet.

| Field | Type | Notes |
|---|---|---|
| id | text | e.g. `E01` |
| feature_area | text | Campaign Building, Lead Research, Email Triage, Voice Pipeline, CRM Memory, Ecosystem, Extension, Safety, Onboarding |
| name | text | short label |
| user_input | text | exact prompt or action description |
| expected_outcome | text | plain-English target |
| must_have_criteria | text[] | rubric — pass requires ALL |
| nice_to_have_criteria | text[] | bonus, doesn't gate pass |
| target_feature_path | text | e.g. `campaign-builder.create`, `inbox.summarize` — what code path this exercises |
| is_active | bool | retire without deleting |
| severity | text | `critical` (launch blocker) / `important` / `nice` |
| created_at, updated_at | timestamptz | |

### `eval_runs`
One row per scenario × execution.

| Field | Type | Notes |
|---|---|---|
| id | uuid | |
| scenario_id | text | FK |
| run_batch_id | uuid | groups a "run all" execution |
| triggered_by | text | `manual`, `cron`, `pre_release_gate` |
| model_version | text | e.g. `google/gemini-3-flash-preview` |
| prompt_version | text | git sha or semver of the prompt |
| actual_output | jsonb | full output captured |
| result | text | `pass` / `partial` / `fail` / `error` |
| judge_reasoning | text | LLM judge's explanation |
| judge_model | text | which model graded |
| latency_ms | int | end-to-end |
| cost_cents | numeric | est. token cost |
| human_override | text | nullable — human reviewer can reclassify |
| human_override_reason | text | |
| created_at | timestamptz | |

### `eval_batches`
Summary row per "run all" execution.

| Field | Type |
|---|---|
| id | uuid |
| triggered_by | text |
| total_scenarios | int |
| pass_count | int |
| partial_count | int |
| fail_count | int |
| error_count | int |
| pass_rate | numeric |
| avg_latency_ms | int |
| total_cost_cents | numeric |
| notes | text |
| created_at | timestamptz |

### RLS
- Admin-only (use `has_role(auth.uid(), 'admin')`).
- Phase 4 adds a public read-only view exposing only aggregated scores per feature_area, not individual scenarios.

---

## Phase 2 — Execution flow

```
┌─────────────────┐
│ /admin/evals UI │  Admin clicks "Run All"
└────────┬────────┘
         │
         ▼
┌─────────────────────────┐
│ edge fn: run-eval-batch │  Creates eval_batches row, fans out
└────────┬────────────────┘
         │ for each scenario:
         ▼
┌─────────────────────────┐
│ edge fn: run-eval       │  
│  1. Execute target path │  ← calls real agent code
│  2. Capture output      │
│  3. Call judge fn       │
│  4. Insert eval_runs    │
└────────┬────────────────┘
         │
         ▼
┌─────────────────────────┐
│ edge fn: judge-output   │  LLM-as-judge with rubric
│  → returns: pass/partial│
│    /fail + reasoning    │
└─────────────────────────┘
```

### Judge prompt template

```
You are a strict QA evaluator for an AI product.

SCENARIO: {{name}}
USER INPUT: {{user_input}}
EXPECTED OUTCOME: {{expected_outcome}}

MUST-HAVE CRITERIA (all required for PASS):
{{must_have_criteria}}

NICE-TO-HAVE (bonus):
{{nice_to_have_criteria}}

ACTUAL OUTPUT:
{{actual_output}}

Respond with JSON via the `score_output` tool:
{
  "result": "pass" | "partial" | "fail",
  "reasoning": "1-3 sentences explaining the call, citing specific criteria",
  "missing_criteria": ["..."],
  "hallucination_detected": boolean
}

Rules:
- PASS only if every must-have is met.
- PARTIAL = most must-haves met, minor issues.
- FAIL = critical must-have missed, hallucination, or wrong intent.
- Be strict. Better to fail and re-run than ship broken.
```

Use Lovable AI Gateway (`google/gemini-2.5-pro` recommended for judge — needs to be smarter than the model being judged). Tool-calling for structured output.

### Cost control
- Cap batch run cost (e.g. fail-fast if estimated cost > $1.00).
- Cache judge results per (scenario_id, output_hash) — re-running same output doesn't re-judge.

---

## Phase 3 — Pre-release gate

Hook into the existing `nightly-session-archive` cron OR a new `pre-release-eval-gate` function:

1. Triggered by manual "Prepare Release" button OR nightly.
2. Runs all `severity=critical` scenarios.
3. If pass_rate < 0.85 → posts to `audit_logs` + creates a P0 launch_task.
4. UI banner: "🚫 Eval gate failing — see /admin/evals/latest"

---

## Phase 4 — Public quality page

`/quality` route — public, no auth.

Renders from `eval_batches` (latest only) + `eval_runs` aggregated by `feature_area`:

```
Glass AI Quality Benchmark — Updated {{date}}

Feature                     Pass Rate    Sample Size
─────────────────────────────────────────────────
Campaign Building              94%           48
Lead Research                  87%           36
Email Triage                   91%           42
Voice Command Repair           96%           24
...
Overall                        92%          312

Methodology: {{link to /docs/eval-methodology}}
Last regression: {{date}} ({{1-line summary}})
```

Powerful for sales calls. Competitors don't have this.

---

## File layout (when built)

```
src/
  pages/admin/
    Evals.tsx               # main page
    EvalScenarios.tsx       # scenario CRUD
    EvalBatchHistory.tsx    # past runs + trend chart
    EvalBatchDetail.tsx     # drill into a run
  components/evals/
    ScenarioForm.tsx
    ResultBadge.tsx
    JudgeReasoningPanel.tsx
    PassRateChart.tsx       # uses recharts
    RunAllButton.tsx
  hooks/
    useEvalScenarios.ts
    useEvalBatches.ts
    useRunEvalBatch.ts
supabase/functions/
  run-eval-batch/           # orchestrator
  run-eval/                 # single-scenario runner
  judge-output/             # LLM-as-judge
docs/
  eval-system-architecture.md   # this file
  eval-methodology.md           # public-facing methodology
```

---

## Seeding from the v1 spreadsheet

When Phase 1 ships, build a one-time `seed-evals` edge function that ingests `glass-ai-eval-scenarios-v1.xlsx` (uploaded to a private storage bucket) and populates `eval_scenarios`. Lock the Excel file as the canonical source until the UI is preferred.

---

## Open decisions (defer to build time)

1. **Judge model**: `google/gemini-2.5-pro` (cheap, smart enough) vs. `openai/gpt-5` (more expensive, more rigorous). Recommend Gemini Pro to start.
2. **Where to capture screenshots/recordings of UI-driven scenarios** (E16, E17 extension tests) — likely needs human-in-the-loop initially; full automation requires Playwright in a worker.
3. **Versioning**: snapshot prompts in DB (`prompt_versions` table) so historical eval runs remain meaningful when prompts evolve.
4. **Privacy**: scenarios may include real lead data. Phase 1 = admin-only; never expose `actual_output` publicly.

---

## Success metrics for the eval system itself

- ≥85% scenario pass rate sustained for 4 consecutive weekly runs → ready for public launch.
- <10% of new bugs in production missed by the eval suite (track via post-mortems).
- Eval batch completion under 10 minutes (else gate becomes a bottleneck).
- Judge-vs-human agreement ≥90% on a 20-sample audit (validates judge isn't drifting).
