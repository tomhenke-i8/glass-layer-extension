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
- Authentication (signup/login) with Lovable Cloud
- Settings, Achievements, Sharing, Reports pages
- Chrome Extension (Manifest V3) with Shadow DOM overlay
- Edge functions: plan-steps, log-session, daily-report, semantic-search, bridge-memory, ingest-scribe, contextual-search, analyze-page, text-to-speech

### ✅ Phase 2: Desktop App — Native Intelligence
- Tauri desktop app (Rust) with system tray + global hotkey (Ctrl+G)
- `capture_screen` command via xcap crate → base64 PNG screenshots
- `get_active_window` command via active-win-pos-rs → title, process, PID
- Desktop bridge (React) with safe dynamic Tauri API access
- Verified working on Windows (screenshot: 852KB, window detection: accurate)

### ✅ Phase 3: Vision AI Backend
- `analyze-screenshot` edge function deployed and tested
- Accepts base64 screenshot + active window context + user goal
- Uses Gemini 2.5 Flash via Lovable AI gateway for multimodal analysis
- Returns contextual AI guidance based on what's visible on screen

### ✅ Phase 4: Desktop Coaching UI
- `DesktopCoachingPanel` component with goal input, analyze button, auto-watch mode
- Live active window polling (every 5s in auto mode)
- Guidance display with animation, re-analyze, and history
- `DesktopStatusPanel` enhanced with live window tracking, capture size display
- Both panels conditionally render only in Tauri desktop environment

---

## Current Phase: Phase 5 — Integration & Polish

### 🔲 5a: End-to-End Desktop Coaching Flow
- Test full loop: goal → capture → analyze → guidance display in Tauri
- Wire "Retry" and "Alternative Path" buttons in coaching panel
- Add guidance persistence to coaching_sessions table

### 🔲 5b: Proactive Preprocessing (from ADR Decision 4)
- On window change, silently pre-analyze top 3-5 likely intents
- Cache predictions in IndexedDB for sub-100ms response
- Cost budget: ~$0.001-0.005 per analysis

### 🔲 5c: Multi-Agent Watchdog (from ADR Decision 2)
- Add 3 passive validation agents (Logic, Safety, Domain)
- Consensus voting before displaying guidance
- Confidence scoring with threshold-based fallbacks

---

## Future Phases

### Phase 6: Second Brain / Perpetual Observer
- Local-first IndexedDB 30-day rolling buffer
- Cloud sync with encrypted long-term storage
- Auto-CRM from browsing patterns
- Daily multi-agent synthesis → strategic insights

### Phase 7: Enterprise Features
- Team management, SSO, custom branding
- Analytics dashboard for org-wide usage
- B2B2C embedded SDK

### Phase 8: Cross-Browser
- Firefox extension port
- Safari extension (separate build pipeline, demand-driven)

---

## Architecture Reference
See `.lovable/contextual-memory-adr.md` for full 36-council ADR with all architectural decisions.
