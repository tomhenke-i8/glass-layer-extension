# Glass AI — Patentable Items List
**Living document — Updated: March 15, 2026**
**Owner:** Innov8 Health LLC
**Review cadence:** Quarterly (next review: June 2026)

---

## Filing Strategy

- **Batch quarterly** into provisional applications covering related clusters
- **Convert strongest** provisionals to utility patents before 12-month deadline
- **Existing filing:** 52-claim provisional patent (filed) covering three-tier deployment model and consent-gated autonomy

---

## Status Legend

| Status | Meaning |
|--------|---------|
| 🟢 Filed | Included in existing provisional |
| 🟡 Candidate | Strong potential, pending quarterly review |
| 🔴 Prior Art | Significant prior art found — likely not patentable |
| ⚪ Needs Research | Not yet evaluated for novelty |

---

## Cluster 1: Trust & Autonomy (Filed)

| # | Invention | Status | Notes |
|---|-----------|--------|-------|
| 1.1 | **Progressive Autonomous Trust Escalation** — Agent earns autonomy through tracked success rates across task categories. Trust tiers (suggest → confirm → auto) based on cumulative performance. | 🟢 Filed | Core of 52-claim provisional. No known prior art doing earned trust per-task-category. |
| 1.2 | **Consent-Gated Action Execution** — Each agent action requires explicit user consent at lower trust tiers, with granular per-action-type consent tracking. | 🟢 Filed | Part of provisional. |
| 1.3 | **Category-Gated Permissions** — Different autonomy levels per task category (e.g., auto for research, confirm-only for email sending). | 🟡 Candidate | Was initially deprioritized. Revisit — may be novel as a UI/UX pattern for agent permissions. |

## Cluster 2: Architecture & Deployment (Filed)

| # | Invention | Status | Notes |
|---|-----------|--------|-------|
| 2.1 | **Three-Tier Glass Layer Architecture** — Browser extension + web dashboard + desktop app sharing a single AI engine with unified behavioral memory across surfaces. | 🟢 Filed | Core architectural claim. |
| 2.2 | **Hybrid Local-Cloud Privacy Routing** — Sensitive data processed locally (extension/desktop), non-sensitive routed to cloud. User controls the boundary. | 🟢 Filed | Novel privacy architecture for AI agents. |

## Cluster 3: Memory & Intelligence (Candidates)

| # | Invention | Status | Notes |
|---|-----------|--------|-------|
| 3.1 | **Browser-Level Behavioral Context Graph** — Continuous passive capture of user behavior (form fills, navigation patterns, dwell time) into a queryable entity-relationship graph that informs AI responses. | 🟡 Candidate | Was initially deprioritized but may be novel as a *consumer-facing* implementation vs. enterprise analytics. |
| 3.2 | **Cross-Product Shared Memory Bridge** — Multiple AI products (Glass AI, VTB) sharing a behavioral memory layer via authenticated event sync, enabling ecosystem-wide personalization. | 🟡 Candidate | The "Brain + Hands" architecture where one product reasons and another executes, sharing memory. |
| 3.3 | **Domain-Aware Task Profiles with Dwell-Time Triggers** — Automatically activating different AI task profiles based on which website domain the user is on + how long they stay. | ⚪ Needs Research | May have prior art in enterprise productivity tools. |
| 3.4 | **Memory Expiration Lifecycle with Monthly Rollup Summaries** — Behavioral data auto-expires but is summarized into compressed monthly rollups before deletion, preserving patterns without raw data retention. | ⚪ Needs Research | Novel privacy-preserving approach to AI memory. |

## Cluster 4: Co-Creation & Consumer AI (Candidates)

| # | Invention | Status | Notes |
|---|-----------|--------|-------|
| 4.1 | **Chat-to-Task-to-Artifact Pipeline** — User describes a goal in natural language → AI generates a structured task framework with editable steps → user refines via chat → AI executes and produces a shareable artifact. | 🟡 Candidate | The specific flow of chat → structured steps → chat refinement → execution is distinctive. |
| 4.2 | **Viral Shared Pages with Embedded AI Context** — User-generated shareable micro-sites that carry embedded AI context, enabling the recipient to interact with the creator's AI-generated content. | 🟡 Candidate | Novel distribution/virality mechanism for AI-generated content. |
| 4.3 | **Consumer Task Library with Proactive Suggestions** — AI proactively suggests tasks based on behavioral patterns, time of day, and engagement history rather than waiting for user commands. | ⚪ Needs Research | Google/Apple do notification-level suggestions, but full task execution from proactive triggers may be novel. |

## Cluster 5: Outreach & Email Intelligence (Candidates)

| # | Invention | Status | Notes |
|---|-----------|--------|-------|
| 5.1 | **Autonomy-Mode-Per-Contact Email Campaigns** — Individual contacts within a campaign can have different autonomy levels (guardian/copilot/auto), allowing graduated trust at the contact level. | 🟡 Candidate | Unique granularity — no known email platform does per-contact autonomy modes. |
| 5.2 | **AI-Driven Email Identity Warming with Promotion Scoring** — Automated warming of new email identities with scoring thresholds that trigger automatic promotion to active sending status. | ⚪ Needs Research | Warming exists but AI-scored automatic promotion may be novel. |

## Cluster 6: Micro-Business Monetization Loop (NEW — File Immediately)

| # | Invention | Status | Notes |
|---|-----------|--------|-------|
| 6.1 | **AI-Agent-Generated Intelligence Product Monetization with Integrated Platform Billing** — Closed-loop system where an AI agent generates a personalized intelligence product (report/audit), user sets pricing with one click, platform handles billing via Stripe Connect with automated commission override (25%), buyer sees watermark/Remix CTA, and automatic affiliate tracking (10% on referred platform subscriptions) with recurring-service upgrade gates. | 🟡 Candidate | Grok prior-art sweep (March 2026) confirms no single system combines all elements. Pieces exist separately (Stripe Connect marketplaces, white-label AI reports, affiliate tools) but the full generate→sell→collect→convert→refer loop inside a consumer AI agent platform is novel. **Patentability: 7.5–8/10.** File new provisional ASAP to establish priority date. |
| 6.2 | **One-Click Micro-Business Provisioning within Autonomous Agent Platform** — System that turns domain-expert users into micro-business operators by providing end-to-end infrastructure: AI report generation, automated masking/gating, payment collection, payout splitting, and buyer-to-seller conversion funnel — all from a single conversational interface. | 🟡 Candidate | No known product provides "Shopify + Jasper + Stripe Connect" hybrid inside an AI agent. Non-obvious combination of business method + system claims. |
| 6.3 | **Viral Distribution Loop with Buyer-to-Seller Conversion and Tiered Commission** — Report buyer sees branded watermark → signs up for platform → becomes seller themselves → original seller earns recurring affiliate commission. Self-reinforcing viral loop embedded in product distribution. | 🟡 Candidate | The specific "buyer becomes seller" flywheel with automatic affiliate tracking is novel in context of AI-generated intelligence products. |

---

## Cluster 7: Platform Composition Engine (NEW — High Value Candidate)

| # | Invention | Status | Notes |
|---|-----------|--------|-------|
| 7.1 | **Unified Task Interface Abstraction with Manifest-Contract Plugin System** — A platform architecture where atomic AI tasks, multi-step chained workflows, and full standalone applications (e.g., Greatest Gift, SiteElev8) share an identical user-facing entry point. External tools integrate via a standardized JSON manifest contract, appearing as native tasks while remaining stateless. The system automatically promotes artifacts through a lifecycle (Task → Creation → Project) based on participant involvement and deployment triggers. | 🟡 Candidate | Meets all three high-value criteria: (1) Novel combination — no known platform unifies consumer AI tasks, external app plugins, and automatic lifecycle promotion under a single interface abstraction. (2) Defensible — directly blocks competitors from replicating the "composition engine" model. (3) Revenue-core — this IS the platform's fundamental value proposition. Individual pieces exist (Zapier chaining, Notion workspaces, iOS app interop) but the full unified consumer-facing implementation is novel. **Patentability: 8/10.** File as system + method claims. |
| 7.2 | **Automatic Lifecycle Promotion with Participant-Triggered State Transitions** — System that detects when a solo artifact (Creation) requires multi-person coordination and automatically provisions project infrastructure (participant tracking, messaging, reminder engines, automation attachments) without user configuration. The transition from "Workshop" to "Control Room" is triggered by deployment actions rather than manual project creation. | 🟡 Candidate | Novel UX pattern — no known system auto-promotes artifacts to managed projects based on participant detection. Strengthens 7.1 as a dependent claim. |
| 7.3 | **Stateless Tool Orchestration via Manifest Contract with Unified Identity Persistence** — External tools receive context via URL parameters, execute statelessly, and return results via postMessage to a central orchestrator that handles identity, persistence, gating, and longitudinal data storage. Tools appear as native platform capabilities while maintaining independent deployment and development lifecycles. | 🟡 Candidate | The specific orchestration pattern (URL params in → postMessage out → central persistence) with unified consumer identity is distinct from enterprise service mesh patterns. Could file independently or as part of 7.1. |

---

## Cluster 8: Not Patentable (Prior Art Found)

| # | Invention | Status | Notes |
|---|-----------|--------|-------|
| 6.1 | In-app feedback deduplication | 🔴 Prior Art | Significant prior art found during research. |

---

## How to Add Items

When either the user or AI identifies a potentially patentable innovation:
1. Add it to the appropriate cluster (or create a new one)
2. Mark it as ⚪ Needs Research
3. During quarterly review, research prior art and upgrade to 🟡 Candidate or 🔴 Prior Art
4. Strongest candidates get batched into the next provisional filing

---

## Quarterly Review Checklist

- [ ] Review all ⚪ items for prior art
- [ ] Assess all 🟡 items for provisional filing readiness
- [ ] Check 12-month deadline on existing provisionals
- [ ] Identify new innovations from recent development work
- [ ] Decide which cluster(s) to file as next provisional
- [ ] Estimate filing costs and timeline

---

*Last full review: March 15, 2026*
*Next scheduled review: June 15, 2026*
