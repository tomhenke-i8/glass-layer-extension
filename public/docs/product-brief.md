# Glass AI — Product Brief (March 2026)

## One-Liner
Glass AI is a consumer-friendly autonomous AI agent that turns "what you're trying to do" into immediate, shareable outcomes — the "Easy OpenClaw."

---

## Problem
People want outcomes, not tools. Today's AI products require users to learn prompting, navigate complex dashboards, or stitch together multiple services. The gap between "I want to plan a birthday party" and actually having invitations sent, RSVPs tracked, and reminders scheduled is still filled with manual work.

---

## Solution
Glass AI collapses entire value chains into a single conversational flow. Users describe what they want in plain language, answer 3–5 clarifying questions, and receive a functional, shareable output — a live micro-site, a legal document, a video, or an automated workflow — in under 60 seconds.

Every output generates a unique URL. Recipients see the result, tap "Create yours in 60 seconds," and the viral loop closes.

---

## Product Architecture

### Three Surfaces, One Engine
| Surface | Technology | Purpose |
|---------|-----------|---------|
| **Web Dashboard** | React + Vite + Tailwind | Primary UI — task library, co-creation, dashboard, settings |
| **Chrome Extension** | Manifest V3 + Shadow DOM | Browser-level coaching overlay, page analysis, form assistance |
| **Desktop App** | Tauri (Rust) | System tray agent, screen capture, clipboard monitoring, global hotkey (Ctrl+G) |

All three surfaces share the same autonomous engine and Lovable Cloud backend.

### Core Engine: Goal → Plan → Execute → Verify
- **42+ skill graph** spanning cognitive skills (analyze, summarize, research) and action skills (click, type, navigate, send)
- **Consent-gated execution** — every action requires user approval until trust is earned
- **Earned Trust system** — after 5 successful runs of a task type, the agent auto-promotes to autonomous mode
- **Immutable audit logs** with timestamps, screenshots, and consent records
- **Tier-based concurrency** — Free: 1 concurrent agent, Pro: 3, Scale: unlimited

### AI Backend
- **Gemini Flash** for co-creation generation (fast, cost-effective)
- **Gemini Pro** for complex reasoning and analysis
- **GPT-5** available at premium tier for highest-quality text output
- **Vision AI** via `analyze-screenshot` for desktop screen understanding
- **30+ Edge Functions** handling generation, search, memory, email, calendar, and more

---

## Key Features

### 🔦 1. Glass Layer Visual Guidance (FLAGSHIP — First in Market)
The Chrome Extension's signature capability: **live, interactive spotlight navigation across any website on the internet**.

**How it works:**
1. User says "navigate me to Azure to set up OAuth" (or any goal on any website)
2. Glass AI opens the target site and identifies the first element to interact with
3. A pulsing spotlight overlay highlights the exact button, link, or field to click
4. User clicks the highlighted element — Glass AI auto-advances to the next step
5. Process repeats until the goal is complete

**Why this is unique:**
| Product | What it does | Limitation |
|---------|-------------|------------|
| **WalkMe / Pendo / Whatfix** | Onboarding overlays | Only work inside the app owner's own product — requires setup by the developer |
| **OpenAI Operator / Google Mariner** | AI browser agents | Take control away from the user — the AI clicks for you |
| **Glass AI Glass Layer** | Visual spotlight guidance | Works on **any website**, keeps the **user in control**, auto-advances on click |

No other published product gives end users interactive visual guidance across the open internet while keeping them in the driver's seat. Protected under Claims 53-76 of the CIP patent filing.

### 2. Consumer Task Library (80+ Tasks)
Ten categories: Home & Family, Finance, Health, Travel, Education, Career, Legal, Creative, Social, and Instant Apps. Each task follows an Explain → Activate two-step flow with contextual "power-up" badges showing available channels (SMS, email, voice, instant app).

### 3. Co-Creation Flow (The "60-Second Magic Trick")
The signature UX pattern:
1. User picks a task (e.g., "Plan a birthday party")
2. AI asks 3–5 conversational questions
3. Storyboard preview renders instantly
4. "Launch" triggers real AI generation via `generate-micro-site`
5. Output is a live, responsive HTML page with a shareable URL
6. Post-creation: copy link, share via text/email, QR code

### 4. Viral Share Infrastructure
- Every generated output gets a unique slug (`/s/{short-id}`)
- Auto-generated OG meta tags for social previews
- "Made with Glass AI" footer on all shared pages
- One-click "Remix" — recipients create their own version instantly
- View count tracking for creators

### 5. Three Persona Modes
| Persona | Focus | Dashboard |
|---------|-------|-----------|
| **Personal** | Life tasks, family, health, finance | Task library + creations gallery |
| **Professional** | CRM, campaigns, deals, documents | Pipeline + analytics |
| **OpenClaw** | Raw engine access, transparency | Full agent console |

### 6. Browser-Level Moat
Unlike API-limited competitors, Glass AI operates at the browser level — navigating actual UIs on Instagram, TikTok, YouTube, banking sites, and government portals. This enables automation on platforms that explicitly restrict API access.

### 6. Intelligence Layer
- **Behavioral Memory** — learns user patterns across sessions
- **Second Brain** semantic search across all captured data
- **Daily Synthesis** — 4-agent intelligence briefing
- **Proactive Intent Prediction** with IndexedDB cache
- **Entity Extraction** with relationship mapping
- **Memory Summaries** with monthly rollups

### 7. Agent Marketplace
- Publish custom agents with the PublishAgentWizard
- Browse community-created agents by category
- Install with one click; rate and review
- Revenue sharing for paid agents (creator sets price, platform takes 25%)

### 8. Invite-Gated Access
Private release controlled via invite codes on the `waitlist` table. Each code is single-use with tracking (`used_at`, `used_by`). No signup without a valid code.

---

## Monetization

| Tier | Price | Key Features |
|------|-------|-------------|
| **Free** | $0 | 3 basic skills, Gemini Flash generation, 1 concurrent agent |
| **Starter** | $49/mo | Full AI SDR, all skills unlocked, email campaigns |
| **Growth** | $149/mo | Marketplace access, custom agents, 3 concurrent agents |
| **Scale** | $249/mo | White-label, API access, SSO, unlimited concurrency |

Stripe integration with subscription gating enforced across the app.

---

## Technical Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18 + TypeScript + Vite + Tailwind CSS |
| UI Components | shadcn/ui + Radix primitives |
| State | TanStack Query + React Context |
| Backend | Lovable Cloud (PostgreSQL + Edge Functions) |
| Auth | Email/password + Google OAuth |
| Desktop | Tauri 2.0 (Rust) with xcap + active-win-pos-rs |
| Extension | Chrome Manifest V3 + Shadow DOM |
| AI Models | Gemini Flash/Pro, GPT-5 via Lovable AI gateway |
| Payments | Stripe (checkout, subscriptions, customer portal) |
| Domain | glassai.dev |

---

## Database Schema (32 Tables)
Core tables include: `profiles`, `user_preferences`, `coaching_sessions`, `agent_runs`, `agent_actions`, `shared_pages`, `user_creations`, `marketplace_agents`, `behavioral_memory`, `memory_summaries`, `entities`, `entity_relationships`, `contacts`, `companies`, `deals`, `email_campaigns`, `campaign_contacts`, `bookings`, `subscriptions`, `audit_logs`, `waitlist`, and more. All protected by Row-Level Security policies.

---

## Codebase Scale
- **~60,000 lines** of battle-tested code
- **29,300 lines** native to Glass AI
- **~30,000 lines** ported from Virtual Team Builder
- **30+ Edge Functions** deployed
- **80+ consumer task templates**
- **42+ agent skills**

---

## Go-To-Market: Tease Release Strategy

**Phase**: Invite-only private release

**Loop**: Invite → Create → Share → Recipient sees output → "Create yours" CTA → New user (with invite) → Repeat

**Success Metric**: Time-to-first-share under 90 seconds

**Launch Sequence**:
1. Seed 50 invite codes to initial testers
2. Monitor co-creation completion rates
3. Track viral coefficient (shares per user)
4. Expand invite pool based on engagement data

---

## Competitive Positioning

Glass AI is **not** another chatbot, not another CRM, and not another no-code builder. It's an **outcome engine** — the user describes what they want, and the agent delivers a finished result. The browser-level moat means it can operate where API-based competitors cannot. The co-creation UX means non-technical users get the same power as developers using raw agent platforms.

**Tagline**: *"Tell me what you're trying to do."*

---

*Glass AI — Part of the Innov8 Ecosystem*
*Domain: glassai.dev*
