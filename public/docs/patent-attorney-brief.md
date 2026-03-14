# ATTORNEY ENGAGEMENT BRIEF — Glass AI Patent Portfolio

## Prepared for: [ATTORNEY NAME]
## From: [INVENTOR NAME]
## Date: March 14, 2026

---

## EXECUTIVE SUMMARY

We have developed a comprehensive autonomous AI agent platform ("Glass AI") with approximately 60,000 lines of production code, 30+ backend functions, a Tauri v2 native desktop application with Rust-level system access, and multiple novel architectural innovations. We have prepared a unified patent application draft, a prior art assessment covering all 26 proposed claims, and this engagement brief.

**We need you to take this package and produce the strongest possible patent portfolio.**

This brief contains:
1. The specific questions we need answered
2. The documents we're providing
3. Our assessment of what we think is novel (for your validation or correction)
4. Recommended filing strategy for your consideration
5. A proposed "Patent Assistant" skill for automating future patent workflows (see Section G)

---

## DOCUMENTS PROVIDED

| # | Document | Contents |
|---|----------|----------|
| 1 | `patent-draft.md` | Complete unified patent application — specification (21 sections) + 26 claims (5 independent + 21 dependent), all figures listed, abstract |
| 2 | `patent-prior-art-assessment.md` | Prior art search on all 26 claims with risk ratings, freedom-to-operate analysis, trade secret recommendations, and strategic guidance |
| 3 | `patent-attorney-brief.md` | This document |
| 4 | `product-brief.md` | Technical product architecture overview |
| 5 | `glass-ai-overview.md` | Product vision, use cases, and competitive positioning |

---

## QUESTIONS FOR ATTORNEY

### A. Filing Strategy

**A1. Should this be filed as one patent application or multiple?**

Our internal assessment suggests 4 separate applications:

- **Application A (Core Engine):** Claims 1, 6–12, 20–24 — autonomous outcome generation, conversational intent, browser execution, earned trust, viral distribution, behavioral memory, outcome-centric paradigm, marketplace
- **Application B (Glass Layer):** Claims 2, 13, 14 — removable simplification layer, multi-persona skinning, autonomy dial
- **Application C (Distribution):** Claims 4, 25 — Glass Native embeddable intelligence, coaching-to-tour persistence, bidirectional analytics
- **Application D (Hybrid Execution & Desktop):** Claims 3, 5, 15–19, 26 — hybrid zero-integration execution, desktop overlay, clipboard intelligence, cross-surface unification, global hotkey, file scanning

**Please advise:** Is this the right split? Cost/benefit of multiple vs. one?

**A2. Provisional vs. Non-Provisional?**

Given:
- Working product with production code
- Competitor ActivationKit emerged March 2026 (no patent filing found)
- "Earned Autonomy" concept in public blog post (Ken Schachter, Feb 2026)
- Google and Anthropic actively patenting browser AI agents

Should we file provisionals immediately for Claims 2 (Glass Layer) and 4 (Glass Native)?

**A3. PCT Filing?**

Web-based product serving global users. PCT now, or secure US first?

---

### B. Claims Assessment

**B1. Which claims are defensible?**

Our strongest claims by internal assessment:
1. **Claim 2 (Glass Layer)** — 🟢 VERY LOW prior art risk. No identified prior art covers a removable simplification layer with faithful subset property.
2. **Claim 3 (Hybrid Execution + Overlay)** — 🟢 LOW risk. DOM + Vision + Accessibility + overlay projection is novel combination.
3. **Claim 4 (Glass Native)** — 🟢 LOW risk but time-sensitive. Coaching-to-tour persistence is novel.
4. **Claim 5 (Cross-Surface Unification)** — 🟢 LOW risk. Protocol-prefix session unification is novel.
5. **Claim 1 (Core Engine)** — 🟡 MODERATE risk. Broad system claim needs careful narrowing.

**B2. Claims to DROP?**

Should any be cut to strengthen the portfolio? We flag Claims 20 (intent prediction) and 22 (memory tiering) as closest to existing prior art.

**B3. Claims we're MISSING?**

Review the product architecture (Document 4). Potentially patentable innovations not yet claimed:
- Invite-gated viral access (single-use codes with tracking)
- "Definition of Done" on task profiles (configurable completion criteria)
- Hub handoff mechanism (mid-task surface transfer)
- PII redaction pipeline as standalone claim
- Patent Assistant skill (AI-automated patent workflow — see Section G)

---

### C. Language & Drafting

**C1. "Operating independently of API availability" — is this safe?**

We changed from "circumventing API restrictions" per internal review. Confirm this language is defensible.

**C2. Numeric specificity — confirm our broadening is appropriate.**

We replaced all specific numbers with "a plurality of" / "a configurable threshold" / "a library of". Correct approach?

**C3. Are the independent claims well-scoped?**

We consolidated from the original 31 claims (6 independent) to 26 claims (5 independent). The original structure had redundant method/medium versions. Confirm this is cleaner.

---

### D. Prior Art & Freedom-to-Operate

**D1. Validate our prior art assessment.**

See Document 2. Most concerning:

| Our Claim | Prior Art | Concern |
|-----------|-----------|---------|
| Claim 1 (trust) | US12235933B2 | Covers trust formation for autonomous agents |
| Claim 1 (intent) | US12380881 (Microsoft) | Covers guided question generation |
| Claim 20 (intent prediction) | US11170777 (Google) | Covers proactive caching for assistants |
| Claim 11 (behavioral memory) | US10505959B1 | Covers behavioral profiling |

**D2. Freedom-to-operate assessment.**

Are we at risk of infringing:
- Google Jarvis/Mariner patents (browser DOM manipulation by AI)?
- US12235933B2 (trust escalation)?
- Google assistant caching patents?

**D3. Prosecution timeline and cost estimate.**

For your recommended strategy, budget for initial filing, prosecution, maintenance, and total cost through grant per application.

---

### E. Trade Secret vs. Patent

**E1. Which innovations should remain trade secrets?**

Our candidates:
- Sensitivity classification algorithms (how PII vs. pattern vs. preference is determined)
- Intent prediction confidence scoring formulas
- Trust promotion threshold calculation logic
- Skill graph dependency topology

Code is not open-source. Competitors must reverse-engineer. Patent disclosure makes algorithms public.

---

### F. Existing Patent Draft Review Service

**F1. If we receive a patent draft from another source (attorney, inventor, AI tool), can you provide a review service?**

We anticipate needing a review workflow for:
- Third-party or AI-generated patent drafts
- Identifying missing claims, weak language, prior art gaps
- Suggesting specific claim rewrites and additions
- Producing a redlined version with attorney annotations

**Please confirm** if this is a service you offer and at what rate structure.

---

### G. Patent Assistant Skill — Proposed Agent Task

We plan to build this patent workflow as an automated agent task within Glass AI itself — a "Patent Assistant" that guides users through the full patent preparation process. This is relevant to you because:

1. **It demonstrates the Outcome-Centric paradigm (Claim 23)** — a user says "I want to patent my idea" and the system handles everything
2. **The workflow itself may be patentable** as an application of the autonomous engine

The proposed Patent Assistant workflow:

| Step | Action | Output |
|------|--------|--------|
| 1 | **Idea Capture** | Structured interview (3–5 questions) capturing the invention concept, technical implementation, and market differentiation |
| 2 | **Prior Art Search** | Automated search of patent databases, academic literature, and product announcements; risk rating per concept |
| 3 | **Draft Application** | AI-generated patent specification with sections, claims (independent + dependent), figures list, and abstract |
| 4 | **Prior Art Assessment** | Comprehensive analysis of each claim against identified prior art, with risk ratings and differentiation strategies |
| 5 | **Attorney Brief** | Generated engagement brief with specific questions, filing strategy, priority order, and cost optimization guidance |
| 6 | **Draft Review** (optional) | If user provides an existing patent draft, AI reviews and suggests improvements, missing claims, and language fixes |
| 7 | **Merge & Finalize** | Combine all documents into a single attorney-ready package |

**Question for attorney:** Would this AI-assisted patent preparation workflow itself be patentable? It represents an application of the Outcome-Centric paradigm where the system autonomously selects which AI models to use, which search databases to query, and what document structure to produce — all from a single user input of "I want to patent [concept]."

---

## OUR PRIORITIES (For Your Reference)

If budget requires prioritization:

1. **Claim 2 — Glass Layer Architecture** — Brand identity and core differentiator. #1 priority.
2. **Claim 4 — Glass Native Distribution** — Time-sensitive. Competitors emerging.
3. **Claim 3 — Hybrid Execution + Desktop Overlay** — DOM + Vision + Accessibility + overlay projection.
4. **Claim 23 — Outcome-Centric Paradigm** — "User describes end-state, system handles everything."
5. **Claim 5 — Cross-Surface Unification** — Novel session unification across browser + desktop.
6. **Claim 1 — Core Engine** — Broadest claim, needs most prosecution effort.

---

## REQUESTED DELIVERABLES

1. **Filing recommendation** — One application or multiple? Provisional or non-provisional? Timeline?
2. **Revised claims** — Rewritten claims addressing any language or scope issues
3. **Prior art validation** — Your own search confirming or expanding our findings
4. **Freedom-to-operate assessment** — Are we at risk of infringing existing patents?
5. **Trade secret recommendations** — Which innovations to patent vs. keep secret
6. **Cost estimate** — For the recommended filing strategy
7. **Figures** — Commission the 18 patent illustrations described in Document 1
8. **Draft review service confirmation** — Rate structure for reviewing third-party/AI-generated drafts

---

## TIMELINE

- **URGENT:** Claims 2 (Glass Layer) and 4 (Glass Native) — file as soon as possible
- **HIGH:** Claim 3 (Hybrid Execution) — active patent battleground with Google/Anthropic
- **Standard:** Remaining claims follow standard prosecution timeline
- **Product launch:** Planned within 30-60 days — any public disclosure considerations?

---

*This brief was prepared with AI-assisted prior art research. All findings should be independently verified by qualified patent counsel.*
