# COMPREHENSIVE PATENT CLAIMS — Prior Art Assessment & Strategy

## For Attorney Review

⚠️ DISCLAIMER: This is an AI-generated assessment intended solely as a starting point for review by a registered patent attorney. It does not constitute legal advice or a formal freedom-to-operate opinion.

---

## PART 1: PRIOR ART ASSESSMENT — ALL CLAIMS

### Claim 1 — Autonomous Outcome Generation System (Core Engine)

**Prior Art Found:**
- **US12057116** — "Intent Disambiguation within a Virtual Agent Platform" — Covers selecting among pre-existing intents, NOT constructing task specifications from scratch via structured dialogue.
- **US12380881** (Microsoft, 2025) — "Prompt Generation for Guided Custom ML Collaboration" — Covers question-generation for ML training collaboration. **Closest prior art** but different domain (ML model training vs. autonomous task execution).
- **US12235933B2** — "Increasing Trust Formation for Autonomous Agents" — Covers statistical trust formation, NOT per-task-type escalation ladders with configurable thresholds and user-initiated demotion.
- **Google Project Jarvis/Mariner** — DOM-injection browser automation. Single-surface only, no skill graph architecture.
- **Anthropic Claude Computer Use** — Vision-only pixel-based approach. Single modality, no overlay projection.

**Assessment:** 🟡 MODERATE RISK for individual components. 🟢 LOW RISK for the *combination* of all six subsystems in a unified independent claim. No prior art covers the complete system.

---

### Claim 2 — Glass Layer (Removable Simplification Layer)

**Prior Art Found:**
- **US12210592B1** — "Transparently Encapsulated AI" — "Transparent" means "explainable" in their patent; in ours, it means "removable/see-through to the raw engine." Fundamentally different concept.
- **US11270214B1** — "Ethical AI Through Explanations" — Adds explanation layers to AI, NOT a removable simplification layer.
- **US9158438B2** — "Multi-level User Interface Theming Engine" — Covers visual theming only, NOT behavioral/tonal adaptation with faithful subset guarantee.

**Assessment:** 🟢 **VERY LOW RISK — STRONGEST NOVEL CLAIM.** No prior art covers: (a) a removable simplification layer, (b) over an autonomous execution engine, (c) with a verifiable faithful subset property, (d) where removing the layer exposes identical code paths. This is genuinely novel and non-obvious.

---

### Claim 3 — Hybrid Zero-Integration Execution + Desktop Overlay

**Prior Art Found:**
- **Google Jarvis/Mariner** — DOM-only. No vision, no overlay projection.
- **Anthropic Claude Computer Use** — Vision-only. No DOM interaction, no overlay.
- **DirectShell** (Feb 2026) — Accessibility layer only. Single modality.
- **AlphaBOLD** (Jan 2026) — Screen-reading AI. Vision-only, local-only.

**Assessment:** 🟢 LOW RISK. The *hybrid combination* of DOM + Vision + Accessibility + transparent overlay projection across browser + desktop surfaces is architecturally distinct from all identified prior art. Each does one modality; we combine three with a novel output mechanism (overlay projection).

---

### Claim 4 — Glass Native (Embeddable Intelligence Distribution)

**Prior Art Found:**
- **ActivationKit** (HN, March 2026) — AI tours via script tag. Similar deployment but lacks: autonomous engine underneath, coaching-to-tour persistence, white-label branding. **No patent filing found.**
- **D-ID Agents Embed** — Video avatar AI agents via script tag. Different domain (video avatars vs. browser automation).
- **Embeddable.com** — AI agents for SaaS onboarding. API-based, not DOM-level.

**Assessment:** 🟢 LOW RISK but ⚠️ **TIME-SENSITIVE**. The coaching-to-tour persistence mechanism is highly novel. File before ActivationKit patents similar approaches.

---

### Claim 5 — Cross-Surface Session Unification

**Prior Art Found:**
- No direct prior art found for unifying browser and desktop AI coaching sessions in an identical schema with protocol-prefix convention.
- **General cross-device sync** — Well-established concept but typically for data sync, not AI coaching session unification with trust score aggregation.

**Assessment:** 🟢 LOW RISK. The specific combination of protocol-prefixed identifiers, identical schema, and unified trust/analytics is novel.

---

### Dependent Claims Assessment Summary

| # | Claim Summary | Risk | Key Prior Art |
|---|---------------|------|---------------|
| 6 | Tiered model selection by subscription | 🟢 | No direct match |
| 7 | Self-contained responsive HTML output | 🟢 | US12536233B1 (Google — different context) |
| 8 | Proactive suggestions during clarification | 🟢 | US11983746B2 (different architecture) |
| 9 | Screenshot audit after each skill invocation | 🟢 | Novel combination with skill graph |
| 10 | Per-task trust tracking + immutable audit | 🟡 | US12235933B2 (different mechanism) |
| 11 | Behavioral memory across surfaces | 🟡 | US10505959B1, BrowserOS Soul Memory |
| 12 | View count tracking for outputs | 🟢 | Standard but novel in context |
| 13 | Three persona configurations | 🟢 | US8037150B2 (comms only, not agents) |
| 14 | Autonomy Dial as composable layer | 🟢 | Novel composability concept |
| 15 | Desktop companion with overlay | 🟢 | No combined prior art |
| 16 | Closed-loop retry/alternative | 🟢 | Novel self-correcting guidance |
| 17 | Clipboard intelligence + source attribution | 🟢 | Novel provenance chain for AI |
| 18 | Global hotkey invocation | 🟢 | Standard mechanism, novel context |
| 19 | Cross-product ecosystem memory bridge | 🟢 | SAMEP (different — cross-agent vs cross-product) |
| 20 | Proactive intent prediction + local cache | 🟡 | US11170777 (Google — different modality) |
| 21 | Multi-agent daily synthesis | 🟢 | Novel in personal productivity context |
| 22 | Sensitivity-based memory tiering | 🟡 | arxiv:2602.17913 (different focus) |
| 23 | Outcome-centric interaction paradigm | 🟢 | Novel totality |
| 24 | Agent marketplace with browser execution | 🟡 | Microsoft Copilot marketplace (API-level only) |
| 25 | Bidirectional analytics for Glass Native | 🟢 | Standard analytics, novel context |
| 26 | Local file system scanner | 🟢 | Novel safety-bounded approach |

---

## PART 2: PRIORITY FILING ORDER

| Priority | Claim | Rationale |
|----------|-------|-----------|
| 🔴 **IMMEDIATE** | Claim 2 (Glass Layer) | Strongest novelty, no meaningful prior art |
| 🔴 **IMMEDIATE** | Claim 4 (Glass Native) | Time-sensitive — competitors emerging |
| 🟠 **HIGH** | Claim 3 (Hybrid Execution + Overlay) | Strong novelty, active patent battleground |
| 🟠 **HIGH** | Claim 5 (Cross-Surface Unification) | Novel, low risk |
| 🟡 **STANDARD** | Claim 1 (Core Engine) | Broad claim needs careful prosecution |
| 🟡 **STANDARD** | Claim 23 (Outcome-Centric) | High strategic value |

---

## PART 3: LANGUAGE WARNINGS

1. **"Operating independently of API availability"** — Use instead of "circumventing API restrictions" throughout. Avoids ToS violation interpretation.

2. **Numeric specificity** — Replace:
   - "42 discrete skills" → "a plurality of discrete skills"
   - "3 to 5 questions" → "a plurality of clarifying questions"
   - "80 pre-configured task templates" → "a library of pre-configured task templates"
   - "5 successful runs" → "a configurable threshold"

3. **"Trojan Horse"** language in Section 12 — Remove from patent filing entirely. Marketing language, potential enforceability issue.

---

## PART 4: TRADE SECRET VS. PATENT CONSIDERATIONS

**Better as trade secrets (don't disclose in patent):**
- Sensitivity classification algorithms (how PII vs. pattern vs. preference is determined)
- Intent prediction confidence scoring formulas
- Trust promotion threshold calculation logic
- Skill graph dependency topology details

**Better as patents (disclose and claim):**
- Glass Layer architecture (competitors could independently discover)
- Hybrid execution architecture (competitors are actively developing single-modality solutions)
- Overlay projection mechanism (visible to users, reverse-engineerable)
- Coaching-to-tour persistence (visible feature, easily copied)

---

## PART 5: FREEDOM-TO-OPERATE RISKS

| Area | Risk | Patent | Mitigation |
|------|------|--------|------------|
| Browser DOM manipulation | 🟡 | Google Jarvis patents (pending) | Our skill graph + overlay approach is architecturally distinct |
| Trust escalation | 🟡 | US12235933B2 | Per-task granularity + manual demotion differentiates |
| Proactive intent prediction | 🟡 | US11170777 (Google) | DOM-based context analysis vs. voice utterance caching |
| Behavioral profiling | 🟡 | US10505959B1 | Personal AI assistance vs. advertising targeting |

---

## DOCUMENTS FOR ATTORNEY

| # | Document | Contents |
|---|----------|----------|
| 1 | `patent-draft.md` | Complete unified patent application — specification (Sections 1–21) + 26 claims (5 independent + 21 dependent) |
| 2 | `patent-prior-art-assessment.md` | This document — prior art search, risk ratings, strategic recommendations |
| 3 | `patent-attorney-brief.md` | Attorney engagement brief — questions, filing strategy, priorities, deliverable requests |
| 4 | `product-brief.md` | Technical product architecture overview |
| 5 | `glass-ai-overview.md` | Product vision, use cases, competitive positioning |

Total claim count: **26 claims** (5 independent + 21 dependent)

---

*Generated: March 14, 2026*
*Assessment based on publicly available patent databases, academic literature, and product announcements as of this date.*
