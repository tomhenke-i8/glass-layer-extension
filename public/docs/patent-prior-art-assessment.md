# COMPREHENSIVE PATENT CLAIMS — Prior Art Assessment & Unified List

## For Attorney Review

⚠️ DISCLAIMER: This is an AI-generated assessment intended solely as a starting point for review by a registered patent attorney. It does not constitute legal advice or a formal freedom-to-operate opinion.

---

## PART 1: PRIOR ART ASSESSMENT — ALL CLAIMS

### Original Claims 1–19 Prior Art Analysis

#### Claim 1(a) / Claim 4 — Conversational Intent Resolution Engine (3–5 question clarification, 80+ task templates)

**Prior Art Found:**
- **US12057116** — "Intent Disambiguation within a Virtual Agent Platform" — Covers intent disambiguation in virtual agents but focuses on selecting among pre-existing intents from user utterance, NOT on structured multi-question clarification dialogues that *construct* a task specification from scratch.
- **US12380881** (Microsoft, 2025) — "Prompt Generation for Guided Custom ML Collaboration" — Covers a system that generates questions based on a task and collaborates with users. **This is the closest prior art.** However, it focuses on ML model training collaboration, not autonomous task execution.
- **US11983746B2** — "Intent Suggestion in Text-Based Conversational Experience" — Covers suggesting intents to users, not conducting structured clarification to build executable task specs.

**Assessment:** 🟡 MODERATE RISK. The core concept of "ask clarifying questions → build task spec" is well-established in conversational AI. **Recommendation:** Narrow the claim to emphasize the *combination* of (a) selecting from 80+ pre-configured templates, (b) producing a structured JSON payload for autonomous execution, and (c) the specific 3–5 question adaptive dialogue with confidence thresholds. The template library aspect adds novelty.

---

#### Claim 1(b) / Claims 5, 13 — Multi-Modal AI Generation Pipeline (tiered models → functional outputs)

**Prior Art Found:**
- **US20230343044A1** — "Multimodal Procedural Guidance Content Creation" — Covers multimodal content creation but for procedural guidance documentation, not autonomous generation of functional web pages, legal docs, and videos from conversational input.
- **US12536233B1** (Google, 2025) — "AI-Generated Content Page Tailored to a Specific User" — Covers dynamically generating content pages for search results. **Relevant** but differs in that Google's system generates pages from search queries for search result display, while our system generates self-contained shareable outputs from conversational task specifications.
- **US11922550B1** — "Hierarchical Text-Conditional Image Generation" — Covers image generation, not multi-format output generation.

**Assessment:** 🟢 LOW RISK. No prior art covers the specific combination of tiered AI model selection + structured task specification input + multiple output format generation (web pages, legal docs, video, workflows) as a unified pipeline. The tiered model selection based on subscription tier is novel.

---

#### Claim 1(c) / Claims 6, 14 — Browser-Level Action Execution Engine (42+ skill graph, DOM-level, circumventing API restrictions)

**Prior Art Found:**
- **Google Project Jarvis/Mariner** — Uses DOM-injection for browser automation. Well-documented but focuses on single-surface (browser only) execution. No patent filing found that claims the specific skill graph architecture.
- **Anthropic Claude Computer Use** — Uses pixel/vision-based approach. Architecturally different (vision-only vs. our hybrid DOM + vision).
- **WO2025024177A1** — "Browser Security via DOM Manipulation" — Covers browser security through DOM manipulation, not autonomous task execution.
- **US12346713B1** — "Unified AI Agent, RPA Robot, and Agentic Orchestration" — Covers a unified agent framework but in the context of RPA process development, not browser-level consumer task execution.
- **arxiv:2602.20867** — "SoK: Agentic Skills — Beyond Tool Use in LLM Agents" — Academic survey of agentic skills. Documents the concept of skill graphs but as a survey, not a specific implementation.
- **ActionEngine (arxiv:2602.20502)** — "Reactive to Programmatic GUI Agents via State Machine Memory" — Covers GUI agent execution with state machine memory. Different architecture (state machines vs. skill graphs).

**Assessment:** 🟡 MODERATE RISK. Browser DOM automation by AI agents is an active patent battleground (Google vs. Anthropic). **Recommendation:** The specific claim of "42+ discrete skills" organized into cognitive and action categories, combined with the Shadow DOM overlay approach, provides differentiation. Emphasize the *structured skill graph topology* rather than just "DOM-level interaction." Consider whether "circumventing API restrictions" language could create enforcement issues — attorneys should review.

---

#### Claim 1(d) / Claims 8, 16 — Consent-Gated Trust Escalation (Manual → Supervised → Autonomous)

**Prior Art Found:**
- **US12235933B2** — "Increasing Trust Formation and Reducing Oversight Costs for Autonomous Agents" — **MOST RELEVANT PRIOR ART.** This patent covers trust formation for autonomous agents with reduced oversight. However, it uses statistical/probabilistic trust scoring, NOT a per-task-type escalation ladder with configurable thresholds and user-initiated demotion.
- **US20240371375A1** (Google) — "Semi-Delegated Calling by Automated Assistant" — Covers semi-delegated actions (some autonomous, some requiring human) in phone calls. Different domain (telephony vs. browser actions) and mechanism (pre-configured delegation vs. earned escalation).
- **Ken Schachter "Earned Autonomy" (Feb 2026)** — Blog post describing a similar earned trust concept for AI agents. Not a patent but demonstrates the concept is becoming known. **File promptly.**

**Assessment:** 🟡 MODERATE RISK. US12235933B2 is close. **Recommendation:** Differentiate by emphasizing: (a) per-task-type granularity (not system-wide trust), (b) configurable threshold (default 5 successful runs), (c) user-initiated manual demotion at any time, (d) immutable audit trail with consent timestamps and screenshots per action, and (e) the three-tier model (Manual/Supervised/Autonomous) rather than a continuous trust score. The *combination* of these elements is novel.

---

#### Claim 1(e) / Claims 9, 17 — Viral Distribution Infrastructure (shareable URLs, OG meta tags, one-click remix)

**Prior Art Found:**
- **US10805367B2** — "Systems and Methods for Sharing Content" — Covers content sharing in social networking but focuses on sharing existing user content, not AI-generated functional outputs with embedded remix capability.
- **US11106877B2** — "Dynamic Text Generation for Social Media Posts" — Covers generating social media text, not shareable functional outputs (web pages, documents) with derivative creation.
- **US12536233B1** (Google) — "AI-Generated Content Page Tailored to Specific User" — Generates pages but for search results, not user-created shareable outputs with remix loops.

**Assessment:** 🟢 LOW RISK. The specific viral loop of AI-generated functional output → shareable URL with OG tags → persistent attribution footer → one-click "remix" derivative creation → new user acquisition is novel. No prior art combines all these elements for autonomous AI-generated content.

---

#### Claim 1(f) / Claims 7, 15 — Unified Multi-Surface Architecture (web + extension + desktop, common engine, seamless handoff)

**Prior Art Found:**
- **US11093200** — "Unified Desktop Triad Control UI" — Covers a unified interface for application launchers, not autonomous AI agent execution across surfaces.
- **Fellou (March 2026)** — "Spatial Agentic AI Browser" — Covers a spatial browser with automation capabilities but is browser-only (no desktop native app with system-level access). No patent filing found.

**Assessment:** 🟢 LOW RISK. No prior art covers the specific combination of web dashboard + browser extension (Shadow DOM) + native desktop application (with screen capture, clipboard, window detection) sharing a single autonomous execution engine and behavioral memory backend with seamless mid-task handoff between surfaces.

---

#### Claim 10 / Claims 11, 18, 19 — Behavioral Memory & Intelligence Layer (interaction patterns, form values, intent prediction, entity extraction, HIPAA)

**Prior Art Found:**
- **US10505959B1** — "Behavioral Profiling Services" — Covers behavioral profiling but for advertising/marketing targeting, not personal AI assistance.
- **US20190188251A1** — "Cognitive Auto-Fill Content Recommendation" — Covers AI-powered form auto-fill but in a content recommendation context, not integrated with an autonomous agent execution engine.
- **US11170777** (Google) — "Proactive Caching of Assistant Action Content" — Covers proactive caching for voice assistants. Related but different modality (voice vs. browser context).
- **BrowserOS "Soul Memory" (March 2026)** — Local-first browser agent memory. Similar privacy-first approach but no autonomous execution engine, no cross-surface unification, no entity extraction/relationship mapping.
- **Microsoft PlugMem (2026)** — Structured memory for AI agents. Academic research on converting interactions to reusable knowledge. Different architecture (agent-to-agent memory vs. user behavioral memory).

**Assessment:** 🟡 MODERATE RISK for individual components (auto-fill, behavioral profiling are well-patented areas). 🟢 LOW RISK for the *combination* of all components within an autonomous agent context with HIPAA compliance and cross-surface memory sharing. **Recommendation:** The claim is strongest when emphasizing the integration of ALL components (patterns + form values + intent prediction + entity extraction + semantic search + HIPAA) into a unified intelligence layer for autonomous execution.

---

### Addendum Claims 20–31 Prior Art Analysis

#### Claim 20 — Glass Layer Architecture (removable simplification layer with verifiable transparency)

**Prior Art Found:**
- **US12210592B1** — "Transparently Encapsulated AI" — Covers transparent AI encapsulation for model explainability. Different concept: "transparent" means "explainable" in their patent; in ours, "transparent" means "removable/see-through to the raw engine."
- **US11270214B1** — "Ethical AI Through Explanations by Coupling Non-Interpretable and Interpretable Systems" — Covers adding explanation layers to AI. Not a removable simplification layer over an autonomous engine.

**Assessment:** 🟢 VERY LOW RISK. **This is your strongest novel claim.** No prior art covers: (a) a removable simplification layer, (b) over an autonomous execution engine, (c) with a verifiable faithful subset property, (d) where removing the layer exposes identical code paths. This is genuinely novel and non-obvious.

---

#### Claim 21 — Embeddable Intelligence Distribution (Glass Native / script tag injection / coaching-to-tour)

**Prior Art Found:**
- **ActivationKit (HN, March 2026)** — AI agent replacing manual tooltip tours via script tag. Similar deployment model but lacks: autonomous engine underneath, coaching-to-tour persistence, white-label branding. No patent filing found.
- **D-ID Agents Embed** — Single script tag AI agent embed. Focuses on video avatar agents, not browser automation or guided tours.
- **Embeddable.com** — AI agents for SaaS onboarding. Similar concept but API-based, not DOM-level browser automation.

**Assessment:** 🟢 LOW RISK but ⚠️ TIME-SENSITIVE. The coaching-to-tour persistence mechanism (converting live AI coaching into replayable tours) is highly novel. File before ActivationKit or similar companies patent similar approaches.

---

#### Claim 22 — Hybrid Zero-Integration Execution (DOM + Vision + Accessibility, no API required)

**Prior Art Found:**
- **Google Jarvis/Mariner** — DOM-only approach
- **Anthropic Claude Computer Use** — Vision-only approach
- **DirectShell (Martin Gehrken, Feb 2026)** — "Universal Application Control Through the Accessibility Layer" — Uses accessibility layer for application control. Single modality.
- **AlphaBOLD demo (Jan 2026)** — Screen-reading AI automation. Vision-only, local-only.

**Assessment:** 🟢 LOW RISK. The *hybrid combination* of all three modalities (DOM + Vision + Accessibility) across two surfaces (browser + desktop) with a unified backend is novel. Each modality alone has prior art; the combination does not.

---

#### Claims 23–31 — Dependent Claims

**Assessment Summary:**
- **Claim 23** (Three personas) — 🟢 LOW RISK. Prior art for UI personas exists but not over an autonomous agent engine.
- **Claim 24** (Autonomy Dial as composable layer) — 🟢 LOW RISK. The concept of composable, independent trust layers is novel.
- **Claim 25** (Bidirectional analytics for Glass Native) — 🟢 LOW RISK. Standard analytics but in novel context.
- **Claim 26** (Cross-product ecosystem memory bridge) — 🟢 LOW RISK. Federated learning patents exist but cross-product behavioral memory bridging within a proprietary ecosystem is distinct.
- **Claim 27** (Agent marketplace with browser-level execution) — 🟡 MODERATE RISK. Microsoft Copilot marketplace, MarketClaw exist. Differentiate via browser-level execution (not API-level) and trust inheritance model.
- **Claim 28** (Proactive intent prediction with local cache) — 🟡 MODERATE RISK. US11170777 (Google) covers proactive caching. Differentiate via DOM-based page context analysis + IndexedDB + autonomous agent integration.
- **Claim 29** (Multi-agent daily synthesis) — 🟢 LOW RISK. Multi-agent systems exist but automated daily behavioral synthesis with consensus aggregation for personal productivity is novel.
- **Claim 30** (Memory tiering with sensitivity-based expiration) — 🟡 MODERATE RISK. Memory tiering exists in academic literature (arxiv:2602.17913). Differentiate via sensitivity classification tied to data type (PII, OTP, patterns) rather than query relevance.
- **Claim 31** (Outcome-centric interaction paradigm) — 🟢 LOW RISK. "Outcome engine" concept is novel in its totality — system autonomously selects surface, model, skills, and format.

---

## PART 2: UNIFIED CLAIMS LIST WITH RISK RATINGS

### Independent Claims

| # | Claim | Risk | Key Prior Art to Distinguish From |
|---|-------|------|----------------------------------|
| 1 | System for autonomous outcome generation (CIRE + MAIGP + BLAEE + Earned Trust + Viral + Unified Surface) | 🟡 | US12235933B2 (trust), US12380881 (guided ML collab) |
| 2 | Method for autonomous outcome generation (method version of Claim 1) | 🟡 | Same as Claim 1 |
| 3 | Non-transitory computer-readable medium (medium version of Claim 1) | 🟡 | Same as Claim 1 |
| **20** | **Glass Layer — removable simplification layer with verifiable transparency** | **🟢** | **US12210592B1 (different "transparency" definition)** |
| **21** | **Embeddable Intelligence Distribution (Glass Native)** | **🟢⚠️** | **ActivationKit (no patent yet — FILE FAST)** |
| **22** | **Hybrid Zero-Integration Execution (DOM + Vision + Accessibility)** | **🟢** | **Google Jarvis (DOM-only), Anthropic (Vision-only)** |

### Dependent Claims

| # | Depends On | Claim Summary | Risk |
|---|-----------|---------------|------|
| 4 | 1 | 80+ task templates with clarifying questions | 🟡 |
| 5 | 1 | Responsive web pages with OG tags + WCAG | 🟢 |
| 6 | 1 | Shadow DOM overlay for browser extension | 🟢 |
| 7 | 1 | Desktop app: screen capture, clipboard, window detection | 🟢 |
| 8 | 1 | Per-task-type trust tracking + immutable audit table | 🟡 |
| 9 | 1 | Persistent footer with attribution + remix CTA | 🟢 |
| 10 | 1 | Behavioral memory: patterns, form values, intent prediction, entities, semantic search | 🟡 |
| 11 | 10 | HIPAA-compliant mode + PII masking + retention policies | 🟢 |
| 12 | 2 | Method: 80+ task templates | 🟡 |
| 13 | 2 | Method: responsive pages with OG + WCAG | 🟢 |
| 14 | 2 | Method: Shadow DOM overlay | 🟢 |
| 15 | 2 | Method: desktop system-level access | 🟢 |
| 16 | 2 | Method: per-task trust + audit table | 🟡 |
| 17 | 2 | Method: viral distribution infrastructure | 🟢 |
| 18 | 2 | Method: behavioral memory layer | 🟡 |
| 19 | 18 | Method: HIPAA + PII masking | 🟢 |
| **23** | **20** | **Three personas (Personal/Professional/OpenClaw)** | **🟢** |
| **24** | **20** | **Product-level Autonomy Dial (Companion → Co-Pilot → Autopilot) as composable layer** | **🟢** |
| **25** | **21** | **Bidirectional analytics for Glass Native** | **🟢** |
| **26** | **22** | **Cross-product ecosystem memory bridge** | **🟢** |
| **27** | **1** | **Agent marketplace with browser-level execution + trust inheritance** | **🟡** |
| **28** | **1** | **Proactive intent prediction with local IndexedDB cache** | **🟡** |
| **29** | **1** | **Multi-agent daily intelligence synthesis** | **🟢** |
| **30** | **10** | **Sensitivity-based memory tiering + monthly rollup summarization** | **🟡** |
| **31** | **1** | **Outcome-centric interaction paradigm (end-state input only)** | **🟢** |

---

## PART 3: STRATEGIC RECOMMENDATIONS

### Priority Filing Order

1. **Claim 20 (Glass Layer)** — Strongest novelty, no meaningful prior art. File first.
2. **Claim 21 (Glass Native)** — Time-sensitive due to ActivationKit emergence. File immediately.
3. **Claim 22 (Hybrid Zero-Integration)** — Strong novelty in combination claim. Google/Anthropic patent war makes this space hot.
4. **Claim 31 (Outcome-Centric Paradigm)** — High strategic value, low prior art.
5. **Claim 24 (Composable Autonomy Dial)** — Novel composability concept.

### Claims Needing Narrowing

- **Claims 1-3** (main independent claims): The breadth of claiming CIRE + MAIGP + BLAEE + Trust + Viral + Unified Surface in a single independent claim is ambitious. Consider whether prosecution would be easier with narrower independent claims for each major subsystem.
- **Claims 4, 8, 10** (template library, trust tracking, behavioral memory): These overlap with more established prior art. Narrow language to emphasize what makes each specifically different from prior art.
- **Claims 27, 28, 30** (marketplace, intent prediction, memory tiering): Moderate risk — ensure dependent claim language clearly differentiates from identified prior art.

### Language Warnings

1. **"Circumventing API restrictions"** (Claims 1c, 2e, 3e) — This language could be problematic. It could be interpreted as facilitating Terms of Service violations. Attorney should review and potentially soften to "operating independently of application programming interface availability."
2. **"42 discrete skills"** — Tying a claim to a specific number may be unnecessarily limiting. Consider "a plurality of discrete skills" or "at least thirty discrete skills" unless the specific number is strategically important.
3. **"3 to 5 questions"** — Similarly, consider "a plurality of clarifying questions" to avoid being designed around with 6-question systems.

### Trade Secret vs. Patent Considerations

The following may be better protected as trade secrets than disclosed in patent claims:
- Specific sensitivity classification algorithms (Claim 30)
- Proactive intent prediction confidence scoring formulas (Claim 28)
- Trust promotion threshold calculation logic (Claim 8)
- Skill graph dependency topology (Claim 1c)

Disclosing these in a patent makes them public; trade secret protection may offer stronger long-term competitive advantage for algorithmic details.

---

## PART 4: DOCUMENTS FOR ATTORNEY

This assessment should be delivered alongside:

1. **Main Patent Draft** — `public/docs/patent-draft.md` (original Claims 1–19 + specification)
2. **Patent Addendum** — `public/docs/patent-addendum-glass-layer.md` (Claims 20–31 + Sections 8–19 + additional figures)
3. **This Document** — Comprehensive prior art assessment + unified claims list + strategic recommendations
4. **Product Brief** — `public/docs/product-brief.md` (technical architecture reference)
5. **Glass AI Overview** — `src/docs/glass-ai-overview.md` (product vision and use cases)

Total claim count: **31 claims** (6 independent + 25 dependent)

---

*Generated: March 14, 2026*
*Assessment based on publicly available patent databases, academic literature, and product announcements as of this date.*
