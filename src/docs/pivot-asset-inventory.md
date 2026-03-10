# Glass AI → "Window into OpenClaw" — Asset Inventory & Strategic Brief
**Date:** March 10, 2026  
**Purpose:** Comprehensive summary for external AI counsel review

---

## 1. WHAT WE HAVE (Reusable Assets)

### A. Virtual Team Builder (VTB) — The Agent Engine That Already Works

The VTB project is a **fully operational autonomous agent system** with real integrations. Here's what exists and is production-tested:

#### Agent Execution Engine (`agent-run/index.ts` — 3,065 lines)
- **Goal → Plan → Execute → Verify loop** already built and running
- Smart model routing (Lite/Flash/Pro tiers based on task complexity)
- Composable skill dependency graph (skills declare `requires`, `produces`, `consumes`)
- **42+ skill definitions** including: email, voice calls, social posting, LinkedIn, calendar, webhooks, research, drafting, reporting, trend scanning, newsfeed curation, proposal generation
- Persona system (Executive, Business, Creative, Technical + custom)
- Output format templates for every content type (LinkedIn posts, X threads, email drafts, research briefs, lead tables, campaign plans)
- Re-planning logic with working memory between steps
- Credit/budget tracking per agent run

#### Real Integrations (Live, Not Mocked)
| Capability | Integration | Status |
|---|---|---|
| **Voice Calls** | ElevenLabs + Twilio | ✅ Live — AI calls contacts with scripted conversations |
| **SMS/Text** | Twilio (A2P 10DLC compliant) | ✅ Live — with messaging service SID |
| **Post to X/Twitter** | X API v2 (OAuth 1.0a) | ✅ Live — rate-limited (8/day), dedup, similarity checking |
| **LinkedIn Posting** | Task queue → extension API | ✅ Live — queued tasks executed by browser extension |
| **LinkedIn Browsing** | Headless browser (Browserless) | ✅ Live — feed scraping, engagement |
| **Email Campaigns** | Resend API + warming pool | ✅ Live — timezone-aware, compliance-gated, anti-spam |
| **Calendar** | Google Calendar API | ✅ Live |
| **Browser QA/Actions** | Browserless (Puppeteer) | ✅ Live — click, type, navigate, assert, screenshot |

#### Compliance & Safety (Already Built)
- **TCPA compliance gate** for voice + SMS (hard block on failure — strict liability)
- Suppressed domains (.gov, .mil, .edu)
- Cross-campaign deduplication
- Daily rate limits per mailbox/agent
- Send-time optimization (recipient timezone + historical open patterns)
- Sunset policy (auto-archive unresponsive contacts)
- Lurker throttle (2x cadence for openers who never reply)

#### Agent Management Types & UI
- `Employee` type with goals, triggers, skills, approval thresholds, credit limits
- `AgentRun` type with full execution tracking (plan, actions, replan history, tokens, working memory)
- Manager hierarchy (agents can manage other agents)
- **Mission Control UI**: Activity Feed, Agent Status Cards, Task Board, Standup Dashboard, Daily Outcomes, QA Status, Critical Alerts
- Working Memory model (current task, context, next steps)

---

### B. Glass AI — Current Codebase Assets

| Component | Status | Reuse for Pivot |
|---|---|---|
| **Tauri Desktop Shell** | ✅ Real (screen capture, window tracking, overlay) | Direct — becomes the "one-click install" |
| **Auth System** | ✅ Real (Supabase Auth, extension auth bridge) | Direct |
| **Consent Tier System** | ✅ Real (Auto/Notify/Confirm/Block) | Maps to per-action agent approval |
| **PII Redaction Engine** | ✅ Real (ML + regex, 12 categories) | Direct — privacy selling point |
| **Audit Log** | ✅ Real (immutable, INSERT-only RLS) | Direct — "I Accept Responsibility" log |
| **Browser Extension** | ⚠️ Read-only observation | Needs click/type/navigate upgrade |
| **Chat Interface** | ⚠️ Guidance-only | Needs task input + live execution feed |
| **Billing Tables** | ✅ Schema exists | Wire to Stripe |
| **Task Templates** | ⚠️ Table exists, no real templates | Populate with 5-10 agent chains |
| **Landing Page** | ⚠️ Coaching pitch | Full rewrite needed |
| **Subscription Table** | ✅ Schema ready ($29/$59/$99) | Wire to Stripe checkout |
| **Organization/Multi-tenant** | ✅ Real (RBAC: Owner/Admin/Member/Viewer) | Enterprise tier feature |
| **Cross-Product Bridge** | ✅ `shared_memory` table | Ecosystem data flow |

---

## 2. WHAT WE NEED TO BUILD

### Sprint 1: Core Agent Engine
1. **Port VTB's `agent-run` engine** to Glass AI's Supabase (edge function)
   - Adapt skill definitions for consumer use cases (simpler, less broker-specific)
   - Add per-action consent checkpoints (unlike VTB which runs autonomously)
   - Wire to Glass AI's audit_logs for "I Accept Responsibility" tracking

2. **Upgrade Extension** from observer to actor
   - VTB already has `run-qa-test` with click/type/navigate/assert/screenshot actions via Browserless
   - Port this action vocabulary into Glass AI's content script for local DOM manipulation
   - Add visual feedback (highlight target → confirm action → show result)

3. **Chat-First UI** with live execution feed
   - Adapt VTB's `ActivityFeed` component pattern
   - Goal input → step-by-step progress → screenshots → completion

### Sprint 2: Monetization
4. **Stripe Integration** — $29 Starter / $59 Pro / $99 Power
5. **Trial + Throttling** — 14-day free, then 5 tasks/day
6. **Landing Page Rewrite** — "Glass AI: Your window into OpenClaw"

### Sprint 3: Marketplace
7. **Marketplace Schema** — agents, versions, installs, ratings, creator profiles
8. **5-10 Starter Templates** (LinkedIn outreach, email campaign, bill pay, file org, etc.)
9. **Safety UX** — per-action consent checkboxes, kill switch, Safe Web Mode indicator

### Sprint 4: Launch Polish
10. **Onboarding** for non-technical users
11. **Activity Feed** with real screenshots
12. **Legal Pages** update for agent execution model

---

## 3. REUSE ASSESSMENT

### Direct Copy from VTB → Glass AI
- `agent-run/index.ts` skill definitions and execution loop (~70% reusable, need to strip broker-specific logic)
- `post-to-x/index.ts` — X posting with rate limits and dedup (100% reusable)
- `send-sms/index.ts` — Twilio SMS with compliance (100% reusable)
- `initiate-voice-call/index.ts` — ElevenLabs voice calls (100% reusable)
- `run-qa-test/index.ts` — Browser action vocabulary (click/type/navigate/assert/screenshot — adapt for user-facing execution)
- `campaign-runner/index.ts` — Email campaign engine (reusable for email automation tasks)
- Employee/AgentRun/AgentAction type definitions (adapt for consumer agent model)
- Mission Control Activity Feed component pattern

### Inspirational (Adapt the Pattern)
- VTB's warming pool / mailbox rotation → Glass AI's "Safe Web Mode" browser pool rotation
- VTB's manager hierarchy → Glass AI's agent chaining in marketplace
- VTB's compliance gates → Glass AI's consent tier enforcement
- VTB's working memory model → Glass AI's agent context persistence

### Don't Copy (VTB-Specific)
- Broker/campaign/contact CRM tables
- Warming pool infrastructure
- InfraMail/Instantly integrations
- LinkedIn account management (too business-specific)

---

## 4. TELEGRAM QUESTION

**Should we add Telegram?** Not for launch. Here's why:
- Our ICP is "non-technical people intrigued by OpenClaw" — they're on iMessage, WhatsApp, and SMS
- Telegram skews developer/crypto audience (not our ICP)
- We already have SMS (Twilio) and Voice (ElevenLabs) — those cover the communication channels our users need
- **Post-launch:** If marketplace creators want a Telegram bot skill, it becomes a marketplace template, not a core feature

---

## 5. QUESTIONS FOR AI COUNSEL

### Legal / IP
1. **"Window into OpenClaw" positioning** — Is there trademark risk? OpenClaw is open source, but using their name in our marketing ("your window into OpenClaw") could trigger issues. What's the line between comparative advertising and trademark infringement?
2. **Agent liability** — When Glass AI autonomously sends an email, posts on LinkedIn, or makes a phone call on behalf of a user, who is legally responsible? The "I Accept Full Responsibility" checkbox is our defense, but is it sufficient? What about TCPA for automated calls? CAN-SPAM for emails?
3. **Terms of Service alignment** — Is using automated agents to click, type, and navigate on third-party websites (LinkedIn, Gmail, etc.) a violation of those platforms' ToS? What's our exposure if LinkedIn detects and blocks users?
4. **Marketplace creator liability** — When User A publishes an agent template that User B runs and it causes damage (sends wrong email, posts something offensive), where does liability land? Platform (us), creator, or user?
5. **Data processing agreements** — If agents access user's email, calendar, LinkedIn, we're processing PII. Do we need DPAs? What about GDPR for EU users?

### Product / Go-to-Market
6. **Pricing validation** — Is $29-99/mo the right range for this ICP? Non-technical experimenters might need a lower entry point ($9-14/mo?) to hit 100K downloads. What's the elasticity curve?
7. **Free tier strategy** — 5 tasks/day post-trial: is this generous enough to demonstrate value but restrictive enough to convert? Or should we do 3 tasks/day?
8. **OpenClaw dependency risk** — What happens if OpenClaw rebrands, pivots, or dies? Our entire launch positioning is tied to their brand. Should we have a contingency message?
9. **Safe Web Mode economics** — Running cloud browsers (Fargate/Browserless) for risky tasks is expensive. At 50K users × 5 tasks/day, what's the infrastructure cost? Should this be Pro-tier only?
10. **Extension vs Desktop** — The Tauri app gives native OS access (screen capture, clipboard), but Chrome extension gives web-page-level DOM control. Do we need both for MVP, or can we launch with extension-only?

### Technical Architecture
11. **Agent execution trust boundary** — Where exactly does local execution end and cloud execution begin? What criteria define "risky" vs "safe" tasks?
12. **Skill portability** — VTB skills use service-role keys and direct DB access. Glass AI consumer agents can't have that. How do we sandbox agent skills so a published marketplace template can't exfiltrate user data?
13. **Rate limiting at scale** — VTB handles ~100 agents for one org. Glass AI could have 50K+ users running agents simultaneously. What's the Supabase edge function concurrency limit and do we need a queue system?
14. **Replay attacks** — If the audit log says "User clicked 'I Accept' for action X" but the user disputes it, what cryptographic proof do we have? Should we sign audit entries?

### Competitive / Strategic
15. **First-mover timeline** — How long until someone else builds "easy OpenClaw"? Weeks? Months? What's the minimum viable moat?
16. **OpenClaw community reaction** — Will they see us as parasitic or complementary? Should we contribute upstream to build goodwill?
17. **App store risk** — Could Google remove our extension for automating clicks on third-party sites? What's the Chrome Web Store policy on browser automation extensions?

---

## 6. RISK MATRIX

| Risk | Severity | Likelihood | Mitigation |
|---|---|---|---|
| OpenClaw trademark dispute | High | Medium | Legal review of "window into" phrasing; have backup positioning ready |
| LinkedIn/Google ToS violation | High | High | Agent actions respect robots.txt; user owns their credentials; "user-initiated automation" framing |
| TCPA violations from voice calls | Critical | Low | Already have compliance gate (hard block on failure) from VTB |
| Agent causes user harm (wrong email sent) | High | Medium | Per-action consent checkpoint + "I Accept" audit log |
| Marketplace template exfiltrates data | Critical | Low | Sandbox execution, no raw DB access, capability-based permissions |
| Supabase edge function limits at scale | Medium | High | Queue system (pg_cron + background workers) for async execution |
| Chrome Web Store rejection | High | Medium | Frame as "accessibility tool" / "task automation assistant"; follow Manifest V3 best practices |
| OpenClaw pivots/dies | Medium | Medium | Backup positioning: "Glass AI — the AI that uses the web for you" |

---

## 7. ARCHITECTURE DECISION

**Should we fork the Glass AI repo?**

**Recommendation: NO. Evolve in place.**

Reasons:
1. ~70% of current code transfers directly (auth, billing schema, consent tiers, audit log, extension infrastructure, Tauri shell, PII engine)
2. A fork creates merge-debt that compounds weekly
3. The "pivot" is additive — we're adding agent execution, not removing coaching. Coaching becomes a premium feature layer later.
4. The existing extension communication protocol (HIGHLIGHT_ELEMENT, GET_PAGE_CONTEXT) naturally extends to CLICK_ELEMENT, TYPE_TEXT, NAVIGATE_TO
5. All database tables are user-scoped with proper RLS — agent execution data fits the same pattern
