# Glass AI — Project Plan & Roadmap

## Product Identity
Glass AI — Universal Visual AI Browser Extension + Desktop App that provides real-time AI-driven coaching overlays on any interface.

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

#### 5a: End-to-End Desktop Coaching Flow
- Retry ("Didn't Work") and Alternative Path buttons wired in coaching panel
- Previous guidance context injected into retry/alternative prompts
- Guidance persistence to `coaching_sessions` table with Save Session button
- Session timing, step history, and desktop tags

#### 5b: Proactive Preprocessing
- `predict-intents` edge function predicts top 5 user intents per window context
- Uses Gemini Flash Lite for fast, cheap predictions (~$0.001/call)
- `intent-cache.ts` IndexedDB cache with 10-minute TTL for sub-100ms response
- Cache hit avoids network call entirely

#### 5c: Multi-Agent Watchdog
- `validate-guidance` edge function with 3 parallel validation agents
- Logic Verifier: checks actionability, specificity, contradictions
- Safety Agent: checks for data loss, security, privacy risks
- Domain Expert: checks terminology, best practices, suggests improvements
- 2/3 consensus required to approve guidance
- Fail-open on agent errors (preserves UX)

### ✅ Phase 6: Second Brain / Perpetual Observer
- Semantic search enhanced to query BOTH `behavioral_memory` AND `memory_summaries`
- Long-term historical data (monthly summaries) now searchable alongside active data
- `daily-synthesis` edge function: multi-agent intelligence briefing
  - Analyst Agent: patterns, anomalies, cross-domain connections
  - Strategist Agent: recommendations, tools, automation opportunities
  - Wellness Coach Agent: digital wellbeing assessment
  - Chairman Agent: synthesizes all 3 into unified daily briefing
- Summarize-then-purge data retention: monthly cron compresses expired data into summaries

---

### ✅ Phase 6b: Context Ingestion Expansion

#### Forward-to-Glass Email Ingestion
- `ingest-email` edge function receives forwarded emails
- AI parsing (Gemini Flash) extracts contacts, decisions, action items, deadlines, key facts
- Stored in `behavioral_memory` with 90-day retention, searchable via Second Brain

#### Calendar Integration
- `calendar-context` edge function processes calendar events
- AI generates meeting prep notes with priorities, key attendees, suggested actions
- Stored as short-lived (7-day) behavioral memory for just-in-time prep

#### Local File Indexing (Tauri)
- Rust-side `scan_directory` command with recursive walk (max depth 5, 50 files, 50KB cap)
- Supports text formats: md, txt, csv, json, py, rs, ts, sql, yaml, etc.
- `index-files` edge function summarizes files with AI, extracts entities
- Desktop bridge `scanDirectory()` exposes to React frontend
- 60-day retention in behavioral_memory

---

## Current Phase: Phase 7 — Enterprise Features

### 🔲 Team Management
- Organization accounts, team invites
- Shared coaching sessions and reports

### 🔲 SSO / Custom Branding
- SAML/OIDC enterprise SSO
- White-label overlay branding

### 🔲 Analytics Dashboard
- Org-wide usage metrics
- Adoption and engagement tracking

---

## Future Phases

### Phase 7: Enterprise Features (Batched)
- Team management, SSO, custom branding
- Analytics dashboard for org-wide usage
- B2B2C embedded SDK

### Phase 8: Cross-Browser (On Hold)
- Firefox extension port
- Safari extension (separate build pipeline, demand-driven)

---

## Architecture Reference
See `.lovable/contextual-memory-adr.md` for full 36-council ADR with all architectural decisions.
