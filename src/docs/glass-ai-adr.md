# Glass AI — Architecture Decision Record (ADR)
**Status:** Active  
**Last Updated:** 2026-03-15  
**Project:** Glass AI (mmgooizxfzrexioyzqvl)  
**Forked From:** dom-navigator-buddy (a2d9112d) on 2026-03-15

---

## 1. Product Identity

Glass AI is a **consumer-facing autonomous AI agent platform** built entirely on Lovable. It is the "Universal Glass Layer" — a transparent intelligence surface projected onto any application (browser or desktop) without modifying the underlying interface.

**Tagline:** "The AI that uses the web for you."

**Core Insight:** The web wasn't built for humans, and nobody is going to rebuild it. Glass AI makes the web that exists — with all its complexity, dark patterns, and buried workflows — navigable by anyone.

---

## 2. Three-Surface Architecture (The Moat)

No competitor ships all three simultaneously. This is the primary defensibility.

### Surface 1: Web Dashboard
- **Tech:** React 18 + Vite + TypeScript + Tailwind + shadcn/ui + TanStack Query
- **Capabilities:** Consumer Task Library (80+ tasks, 10 categories), Co-Creation Flow ("60-Second Magic Trick"), Three Persona Modes (Personal/Professional/OpenClaw), Full CRM, Email Campaigns, Booking/Scheduling, Agent Workflows, Marketplace, AI Chat with Guide Me, Reporting, Documents, Achievements, Org Management, Billing (Stripe), Sharing Infrastructure with viral Remix loop

### Surface 2: Chrome Extension
- **Tech:** Manifest v3 + Shadow DOM (4,849-line content script) + Background Service Worker (820 lines)
- **Capabilities:** Shadow DOM isolated overlay, floating chat, visual step-by-step guidance, step execution engine (click/type/navigate/screenshot/assert/extract), passive Scribe mode, Universal Form Intelligence, session continuity, context menu integration, Save to Second Brain, multi-agent watchdog validation, task profile matching, CoPilot Handshake protocol

### Surface 3: Tauri Desktop App
- **Tech:** Tauri v2 + Rust + xcap + active-win-pos-rs + Clipboard Manager
- **Capabilities:** System-wide screen capture, active window detection, clipboard intelligence (source-window tagging, 50-entry history), local file scanning (5 levels, 50 files, 50KB each), native transparent click-through overlay, global hotkey (Ctrl/Cmd+G), system tray, auto-start, 12 IPC commands

### Compound Security Property
- Web: RLS-enforced data isolation, server-side enforcement, audit logs
- Extension: Shadow DOM isolation, chrome.storage auth, Scribe disclosure, watchdog validation
- Desktop: Local-first privacy (95% on-device), read-only file access, process-level isolation
- An attacker must compromise all three surfaces — server, browser extension, AND native process

---

## 3. Contextual Memory Architecture (Four-Tier Model)

### Tier 0 — Task-Scoped Capture (Implemented)
- OTPs, confirmation codes, reference numbers, API keys via regex
- Storage: `chrome.storage.session` (cleared on browser close)
- TTL: OTP 5min, codes 1hr, passwords never stored
- PII auto-masking BEFORE storage (SSN, credit cards, health data BLOCKED)

### Tier 1 — Session Continuity (Implemented)
- Active goal, step progress, DOM snapshot hash, chat history
- Storage: `chrome.storage.session` + in-memory
- Survives page navigations during active guidance

### Tier 2 — Behavioral Memory (Implemented)
- Page visits, form values, contact info, recurring workflows
- Storage: IndexedDB (local-first, 30-day rolling) + cloud sync to `behavioral_memory` table
- Powers Universal Form Intelligence across domains

### Tier 3 — Second Brain Cloud Sync (Partial)
- Semantic embeddings, daily synthesis, cross-device state
- Storage: Lovable Cloud (encrypted)
- Natural language search via `semantic-search` edge function

---

## 4. Autonomy Dial Framework

Glass AI follows a progressive trust escalation — the "Autonomy Dial."

### Phase 1: Companion (Current)
- Observe, suggest, fill forms with consent, guide visually
- Human clicks every button, makes every decision

### Phase 2: Co-pilot (Near-term)
- Auto-execute low-risk actions (fill known fields, click "Next")
- Confirm medium-risk ("I'm about to navigate — OK?")
- Always-confirm high-risk (submit, purchase, delete, send)

### Phase 3: Autopilot (Future)
- Full task execution with human override
- Complete audit trail with step-by-step replay
- Anomaly detection pauses execution on pattern changes

### Earned Trust System (Four Tiers, Per-Task-Type)
| Tier | Threshold | Behavior |
|------|-----------|----------|
| Confirm | Default | Shows preview, requires explicit "Allow" |
| Notify | 3+ successful runs | Executes immediately, sends summary |
| Auto | 7+ successful runs | Executes silently, logged to audit trail |
| Scheduled | 10+ successful runs | User can schedule recurring autonomous execution |

Each task type tracks independently. Every action has immutable audit log with `consent_given` timestamps.

---

## 5. Universal Form Intelligence

**Core concept:** Glass AI already *sees* data during normal browsing. The question is whether it *remembers* and *suggests* it when encountering a matching field later. This is not CRM-specific — it works on ANY site with ANY form.

**Use cases:** CRMs, tax software, healthcare portals, e-commerce checkouts, government forms, developer tools, HR/onboarding, insurance applications, academic submissions, any SaaS settings page.

**Field matching:** AI-based semantic label matching (not hardcoded field maps).

**Privacy:** Local-first, user consent required, PII auto-masked, human-in-the-loop UX.

---

## 6. Cross-Product Ecosystem (Brain/Hands Architecture)

Glass AI operates as the **Brain** (reasoning engine). External execution is delegated:

### Virtual Team Builder (VTB) — The "Hands & Feet"
- **Project:** team-mate-forge (ymfmhegglhbibszrnhug → tbvedtvlrnsqjriqgtsd)
- **Bridge:** `VTB_API_KEY` + `VTB_SUPABASE_URL` secrets configured
- **Delegates:** Email (InfraMail/Resend SMTP), SMS (Twilio), Voice Calls (ElevenLabs+Twilio), Social Posting (X API v2 OAuth 1.0a), Browser QA (Browserless/Puppeteer)
- **Auth:** Custom `CROSS_PROJECT_API_KEY` header (not service role keys)
- **Compliance:** TCPA gate for voice/SMS, CAN-SPAM for email, send-time optimization, warming pools

### Ecosystem Products
- **PortalHub.AI** — Contextual memory and workflow orchestration
- **5500 Insights** — Compliance intelligence (Form 5500 data)
- **SiteElev8** — Hosted broker portals and service centers
- **ChessIQ** — Gamification / engagement
- **Innov8 Executive Hub** — Master dashboard

### Shared Infrastructure
- `shared_memory` table for cross-product events
- `bridge-memory` edge function for sync
- `ecosystem-sync` edge function for data flow
- Shared Supabase project (ymfmhegglhbibszrnhug) for orchestration

---

## 7. Backend Engine (46+ Edge Functions)

All built natively on Lovable. Key functions:

| Function | Purpose |
|----------|---------|
| `agent-run` | Goal → Plan → Execute → Verify orchestration |
| `plan-steps` | AI step planning (navigate, coach, parse, watchdog, chat modes) |
| `chat` | Multi-turn AI conversation handler |
| `send-email-proxy` | Routes email via BYOE or VTB managed pool |
| `campaign-runner` | Automated email campaign execution |
| `analyze-page` / `analyze-screenshot` | DOM + Vision AI analysis |
| `generate-micro-site` | AI-generated shareable HTML pages |
| `semantic-search` | Vector-based search across captured data |
| `ingest-scribe` | Behavioral observation batch processing |
| `populate-form` | Universal form auto-fill from memory |
| `predict-intents` | Proactive intent prediction with IndexedDB cache |
| `validate-guidance` | Step plan safety validation |
| `redact-pii` | PII redaction before storage |
| `mcp-server` | Model Context Protocol integration |
| `extract-entities` | NLP entity extraction + relationship mapping |

---

## 8. AI Model Routing

All AI calls via Lovable AI Gateway — no external API keys required:

| Model | Use Case |
|-------|----------|
| Gemini 2.5 Flash | Co-creation, fast tasks, form intelligence |
| Gemini 2.5 Pro | Complex reasoning, page analysis, entity extraction |
| Gemini 3 Flash Preview | Fast next-gen tasks |
| Gemini 3 Pro Image | Image generation for co-creation |
| GPT-5 | Highest-quality text, complex multi-step chains |
| GPT-5 Mini | Balanced cost/quality for everyday agent tasks |
| GPT-5 Nano | High-volume classification, summarization |

---

## 9. Database (40+ Tables, Full RLS)

Core tables: profiles, coaching_sessions, agent_runs, agent_actions, agent_workflows, behavioral_memory, memory_summaries, entities, entity_relationships, contacts, companies, deals, contact_activities, email_campaigns, campaign_contacts, email_domains, email_identities, email_tracking, bookings, booking_pages, booking_availability, meeting_recordings, subscriptions, audit_logs, daily_reports, marketplace_agents, marketplace_installs, task_templates, task_trust_scores, engagement_streaks, shared_memory, shared_pages, organizations, org_members, report_configs, sales_documents, browser_task_profiles, popular_queries, feature_requests, tour_definitions, nudge_notifications, template_activity

All protected by Row-Level Security. Sensitive operations use service_role enforcement.

---

## 10. Viral Distribution Architecture

### The Loop
1. User creates something via Co-Creation Flow (60 seconds)
2. Output hosted at `/s/{short-id}` with auto-generated OG tags
3. "Made with Glass AI" footer + one-click "Remix" CTA
4. Recipient clicks Remix → becomes new user → creates own output → shares
5. Each shared page = organic acquisition channel

### Marketplace Network Effects
- Published agents = free acquisition (each install = new user exposure)
- Creator economy: set price, platform takes 25%
- Ratings/reviews drive discovery
- Trending queries → promoted to task templates

---

## 11. Pricing Model

| Tier | Price | Key Limits |
|------|-------|-----------|
| Free | $0 | 5 tasks/day, basic models |
| Starter | $29/mo | More tasks, Pro models |
| Pro | $59/mo | Full access, priority execution |
| Power | $99/mo | Unlimited, scheduled agents, API access |

Metering unit: agent execution minutes.

---

## 12. Glass Native (Embeddable — Planned)

A `<script>` tag that injects guided tours + AI assistance directly into third-party websites. Appears as native feature of host site. Managed centrally (no redeployment). Trojan horse distribution: client sees branded onboarding tool, users experience Glass AI.

---

## 13. Risk Matrix

| Risk | Severity | Mitigation |
|------|----------|-----------|
| Platform ToS violations | High | User-initiated automation framing, robots.txt respect |
| TCPA violations (voice/SMS) | Critical | Compliance gate (hard block) from VTB |
| Agent causes harm | High | Per-action consent + audit log + watchdog validation |
| Marketplace template data exfiltration | Critical | Sandbox execution, capability-based permissions |
| Chrome Web Store rejection | High | "Accessibility/task automation assistant" framing |
| OpenClaw pivots/dies | Medium | Backup: "the AI that uses the web for you" |
| Supabase scale limits | Medium | Queue system (pg_cron + background workers) |

---

## 14. Key Architectural Decisions

1. **Three-surface architecture** over single-surface — highest switching cost, compound security
2. **Local-first privacy** — vendor has less access than user (inverse of industry default)
3. **Progressive trust** over binary consent — 4-tier earned autonomy per task type
4. **Brain/Hands separation** — Glass AI reasons, VTB executes external actions
5. **Lovable AI Gateway** for all models — no external API key management
6. **Shadow DOM isolation** — zero CSS/JS conflicts with host pages
7. **Universal Form Intelligence** — works on any site, any form, zero pre-configuration
8. **Viral output loop** — every generated page is a distribution channel
9. **Marketplace as growth engine** — each published agent = free acquisition

---

## 15. What No One Else Has (Unique Capabilities)

1. Three-surface deployment with seamless context continuity
2. Shadow DOM browser overlay on any website
3. Graduated trust escalation (4 tiers, per-task, audited)
4. Multi-agent watchdog validation before execution
5. Local-first architecture (vendor has less access than user)
6. Clipboard intelligence with source-window tagging
7. Native transparent overlay on any application
8. Consumer co-creation → shareable micro-site in 60 seconds
9. Viral Remix loop built into every output
10. Cross-product memory bridge (Glass AI ↔ PortalHub ↔ VTB)
11. Universal Form Intelligence (any site, any form)
12. 4,849-line content script with step execution engine
13. PII redaction before storage
14. MCP Server for Model Context Protocol

---

## 15. Federated Satellite Admin Pattern

**Decision:** Satellite apps (Greatest Gift, SiteElev8, future tools) follow a **federated + funnel** admin architecture.

### Principles

1. **Data stays centralized** — Glass AI's backend is the single source of truth for all satellite data (tribute participants, audit results, etc.)
2. **Each satellite owns its contextual admin** — The view that makes sense *in that product's context*. Greatest Gift shows "who signed up for Team Nancy." SiteElev8 shows "your audit history."
3. **Glass AI owns the aggregated view** — Cross-cutting admin across all tributes, all audits, all clients. The power-user dashboard.
4. **Satellites read via authenticated edge functions** — A thin API filtered by scope (e.g., `tribute_slug`, `user_id`). Satellites never get direct DB access.
5. **Every satellite admin is a conversion surface** — Not a dead end. Each screen answers "what's next?" and at least one answer leads deeper into the Glass AI ecosystem.

### Decision Rule for New Apps

> **"Does this tool have its own end users who'll never log into Glass AI?"**
> - **Yes** → It gets its own lightweight admin (designed as an on-ramp)
> - **No** → Centralize the admin here

### Implementation Pattern

- **Satellite side:** Fetch own data via edge function API, display contextual admin, include subtle "powered by" and "explore more" CTAs
- **Glass AI side:** Full admin panel in the Admin Command Center with cross-product filtering and aggregation
- **Email follow-ups:** Contributors/participants receive well-crafted drip sequences (via VTB) that introduce the broader ecosystem through relevant next actions

---

## 16. Ecosystem Conversion Contract

Every satellite app (Greatest Gift, SiteElev8, VTB dashboards) follows a **four-tier conversion pattern** designed to be invisible during task execution and persuasive only after value delivery.

### Tier 1 — Ambient Badge (Always On)
- Small "Powered by Glass AI" footer link
- No interstitial, no modal, no disruption
- Already implemented in Greatest Gift

### Tier 2 — Floating Widget (Delayed)
- Small corner button appears after 30s or meaningful scroll
- Label: "✨ Need help with something else?"
- Click opens a micro-menu of 3 relevant Glass AI tasks (contextual to the satellite app's domain)
- Dismissible, remembers dismissal for 7 days via `localStorage`

### Tier 3 — Post-Task CTA (Completion Moment)
- **This is the highest-converting touchpoint.** Fires only after the user completes their primary task (tribute signup, site audit, outreach sent)
- Emotional state is high, trust is earned, receptivity peaks
- Shows: "Want Glass AI to help with something for *you*?" + 2-3 example tasks
- Links to `https://glassai.dev/auth?ref={satellite}&task={completed_task}`
- Never blocks, always skippable

### Tier 4 — Conversion Email Sequence (Off-App)
- 3-email drip via VTB (already documented in ADR Section 15)
- Fires hours/days after task completion
- Focuses on emotional resonance, not feature lists

### Implementation: Shared Snippet (`glass-ecosystem.js`)

Every satellite app includes a single `<script>` tag:
```html
<script src="https://glassai.dev/glass-ecosystem.js" data-app="greatest-gift"></script>
```

The snippet handles:
- Footer badge injection (Tier 1)
- Floating widget with delayed appearance (Tier 2)
- `glass:task-complete` custom event listener for post-task CTA (Tier 3)
- Attribution tracking (`ref` and `task` params)
- Respects user dismissals via `localStorage`
- Zero dependencies, <5KB, works on any site

### Satellite Integration Contract
1. Include the `<script>` tag with `data-app` attribute
2. Fire `window.dispatchEvent(new CustomEvent('glass:task-complete', { detail: { task: 'tribute-signup' } }))` on task completion
3. Optionally pass `data-tasks="career-coach,site-audit,outreach"` to customize widget suggestions
4. Do NOT embed Glass AI iframes, sidebars, or navigation — the snippet handles all conversion surfaces

### Anti-Patterns (Do NOT)
- ❌ Iframe the Glass AI sidebar or nav into satellite apps
- ❌ Show conversion CTAs before task completion
- ❌ Gate satellite functionality behind Glass AI auth
- ❌ Duplicate Glass AI components in satellite codebases

> **Principle:** Satellites earn conversion through delivered value. The ecosystem snippet is the only integration point — one script tag, two events, zero friction.

---

*This ADR consolidates: contextual-memory-adr.md, plan.md, glass-ai-overview.md, and pivot-asset-inventory.md from the original project, plus all context from the current build.*
