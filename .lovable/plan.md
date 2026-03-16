# Glass AI — Project Plan & Roadmap

## Product Identity
Glass AI — Consumer-friendly autonomous AI agent that turns "what you're trying to do" into immediate outcomes. The "Easy OpenClaw" — outcome-driven search meets Lovable-as-a-service.

---

## Completed Milestones

### ✅ Phase 0: Foundation Merge
- Merged Web Navigator AI, UniCoach Guide, and Web Whisperer into unified codebase
- Consolidated routing, edge functions, and extension files
- Unified design system with semantic tokens

### ✅ Phase 1: Core Web Platform
- Landing page with Hero, Features, CTA, Use Cases, Social Proof
- Dashboard with stats, recent sessions, quick actions
- Coaching panel with extension-bridge integration
- Authentication (signup/login) with Lovable Cloud + Google OAuth
- Settings, Achievements, Sharing, Reports pages
- Chrome Extension (Manifest V3) with Shadow DOM overlay
- Edge functions: plan-steps, log-session, daily-report, semantic-search, bridge-memory, ingest-scribe, contextual-search, analyze-page, text-to-speech

### ✅ Phase 2: Desktop App — Native Intelligence
- Tauri desktop app (Rust) with system tray + global hotkey (Ctrl+G)
- `capture_screen` command via xcap crate → base64 PNG screenshots
- `get_active_window` command via active-win-pos-rs → title, process, PID
- Desktop bridge (React) with safe dynamic Tauri API access
- Clipboard monitoring with history (last 50 entries)

### ✅ Phase 3: Vision AI Backend
- `analyze-screenshot` edge function deployed and tested
- Uses Gemini 2.5 Flash via Lovable AI gateway for multimodal analysis
- Returns contextual AI guidance based on what's visible on screen

### ✅ Phase 4: Desktop Coaching UI
- `DesktopCoachingPanel` with goal input, analyze, auto-watch mode
- `DesktopStatusPanel` with live window tracking, capture display

### ✅ Phase 5: Integration & Polish
- Retry/Alternative Path in coaching panel
- Proactive intent prediction with IndexedDB cache
- Multi-agent watchdog with 3-agent consensus
- Second Brain semantic search across behavioral_memory + memory_summaries
- Daily synthesis with 4-agent intelligence briefing
- Context ingestion: email, calendar, local files

### ✅ Phase 6: Agent Execution Engine
- Goal → Plan → Execute → Verify loop
- 42+ skill graph (cognitive + action skills)
- Consent-gated execution with audit logs
- Tier-based concurrency limits
- Agent marketplace with PublishAgentWizard

### ✅ Phase 7: Consumer Task Library & Outcome-Driven Search
- 80+ curated consumer tasks across 10 categories
- Two-step Explain → Activate flow (detail view + co-creation)
- "Instant Apps" category (expense splitter, chore chart, pet sitter sheet)
- Superpower discovery banners (email, SMS, voice, instant apps)
- Power-up badges on tasks showing channel capabilities
- "Create Your Own" + community sharing CTA
- Co-Creation Flow (StoryCoPilot pattern) with storyboard preview

---

## Current Phase: Phase 8 — The iPhone Moment

### Goal: Make the first 60 seconds magical enough that users share the output

---

### Sprint 8A: Real AI Generation (the "60-second magic trick")
**Status: ✅ Complete**

- [x] **Wire Co-Creation → Lovable AI backend**
  - `generate-micro-site` edge function takes Co-Creation answers + template type
  - Uses tiered AI models via Lovable AI gateway
  - Returns rendered HTML that gets saved as a shareable page
  - Both CoCreationFlow (wizard) AND CoCreationChat (conversational) now call this

- [x] **Tiered generation quality**
  - Free tier: Gemini Flash Lite (fast, good enough for most tasks)
  - Starter tier: Gemini Flash (balanced quality)
  - Pro tier: Gemini Pro (higher quality, more polish)
  - Premium: GPT-5 (best quality, especially for text-heavy outputs)
  - User sees quality badge + "Upgrade for Pro quality" nudge after generation

- [x] **"Wait, what?" capability suggestions during co-creation**
  - After user answers questions, AI proactively suggests power-ups
  - SMS invites, email blast, voice messages, auto-reminders, calendar sync, social share, gift registry
  - Contextual — only suggests relevant channels for the task type

- [ ] **Video creation for the influencer angle** (deferred to 8D)
  - Co-Creation → storyboard → WebM render (existing videoRenderer.ts)
  - Basic text-card frames work; AI image generation per scene pending
  - Target audience: young creators who want YouTube/TikTok content

---

### Sprint 8B: The Shareable Link (the viral object)
**Status: ✅ Complete**

Every output needs a real, live URL that recipients can open.

- [ ] **Micro-site hosting**
  - Store generated HTML in Supabase Storage
  - Serve via edge function at `/s/{short-id}` or subdomain
  - Recipient sees the page, with "Made with Glass AI" footer
  - Footer links to Glass AI → viral loop

- [ ] **Share flow**
  - After generation: "Share this" → copy link, text, email, QR code
  - Social meta tags (OG image, title, description) auto-generated
  - Optional password protection for private pages

- [ ] **"How did you make this?" moment**
  - Recipients see a subtle "Create yours in 60 seconds" CTA
  - One-click remix: recipient can create their own version
  - This IS the viral loop — output → recipient → new user → new output

---

### Sprint 8C: The Capability Cascade (the "oh, it does THAT too?" moment)
**Status: ✅ Complete**

Users discover depth through use, not upfront feature lists.

- [x] **In-flow capability reveals**
  - Mid co-creation wizard: SMS invites, email blast, voice messages, auto-reminders, calendar sync, social share, gift registry
  - Contextual and non-intrusive — only shows relevant channels for the task type
  - "Wait, did you know?" interstitial cards between wizard steps

- [x] **Post-creation upsell cascade**
  - CapabilityCascade component fires after page generation
  - Event-specific: SMS invites, auto-reminders, calendar sync, RSVP tracking
  - Announcement-specific: email blast to contact list
  - Generic: video creator, CRM, campaigns, reports, marketplace
  - First-time-only reveals stored in localStorage

- [ ] **Community sharing + licensing** (deferred to Phase 10)
  - Post-creation: "Want to share this with the community?"
  - Options: Free (share template) or Paid (set price, platform takes 25%)
  - Platform terms: all created agents are licensable by Glass AI
  - Creator dashboard showing installs, revenue, ratings

---

## Future Phases

### Phase 9: Closed-Loop Delivery
- Persistent agent runtime via desktop app (Tauri) or browser extension
- Agent doesn't just create — it runs continuously (reminders, monitoring, updates)
- "Set it and forget it" experience for recurring tasks

### Phase 10: Network Effects
- Community-created task library grows organically
- Discovery algorithm surfaces trending/popular templates
- Creator economy with ratings, reviews, revenue tracking
- Cross-pollination: "People who used Birthday Party also used..."

### Phase 11: Enterprise
- Organization accounts, team management, SSO
- Shared agent libraries within orgs
- Analytics dashboard for org-wide usage
- White-label + API access (Scale tier)

---

## Architecture Reference
See `.lovable/contextual-memory-adr.md` for full 36-council ADR with all architectural decisions.
