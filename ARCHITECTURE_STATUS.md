# Glass AI — Architecture Status Inventory
<!-- Auto-update this file after every significant build session -->
<!-- Last updated: 2026-04-18 -->
<!-- Deploy bump: force-publish auth hydration fixes (v2026.04.18.3) -->

## Project Identity
- **Domain**: glassai.dev
- **Backend**: Lovable Cloud (Supabase project `mmgooizxfzrexioyzqvl`)
- **Extension**: Chrome MV3, version 9.26
- **Desktop**: Tauri v2 (shell only, not shipping)
- **Ecosystem Role**: Orchestrator / Brain — all satellite apps route through Glass AI for auth, persistence, and monetization

---

## Wired Features (functional backend + UI)

### Authentication & Users
- ✅ Email/password auth (Supabase Auth)
- ✅ Google OAuth (extension flow with `extension_login=true` guard)
- ✅ Auth recovery hardening — stale/expired local sessions now auto-clear before new OAuth attempts
- ✅ Startup storage hardening — safe local/session storage access prevents blank-screen crashes when browser storage is unavailable
- ✅ Browser cache/PWA reset hardening — one-time boot cleanup now unregisters stale workers and clears old caches that were serving broken black-screen bundles in regular Chrome/Edge sessions
- ✅ PWA/service-worker shutdown — production no longer ships the plugin-managed worker, and boot now forces a one-time reload after clearing stale worker/caches so branded routes fetch fresh bundles immediately
- ✅ Branded lazy-chunk recovery — `/b/:slug` and broker portal modules now force a one-time reload on stale dynamic-import failures, which addresses the load-then-black-screen behavior after revisits/back-forward navigation in regular Chrome/Edge
- ✅ Branded-route auth + error isolation — `/b/:slug` now wraps broker pages in AuthProvider + ErrorBoundary so useAuth() works and render failures show a reload prompt instead of a black screen
- ✅ Branded auth bootstrap hardening — Innov8 portal now waits for restored auth state before rendering user-bound broker flows, preventing the post-loader blank screen on fresh reloads
- ✅ Broker client lazy bootstrap — onboarding and campaign widgets now request backend access on demand instead of importing it at module load, preventing campaign-tool clicks from collapsing into the fallback card on stale live bundles
- ✅ Broker Google OAuth hardening — Innov8 onboarding now uses the managed cloud OAuth client directly with safe local session cleanup, avoiding the "Google sign-in unavailable" failure on branded onboarding
- ✅ Broker login flow hardening — onboarding now syncs step state with live auth status, preserves onboarding intent across OAuth redirects, and keeps branded auth callbacks on the active origin so broker Google sign-in resumes in the onboarding flow
- ✅ Broker onboarding natural-next-step mode — rigid visible stepper removed in favor of a guided single-action flow, and broker Google sign-in now lazy-loads auth wiring to reduce callback-time onboarding crashes
- ✅ Broker OAuth callback hydration on branded route — `/b/innov8` now consumes Google callback tokens directly on return and clears the hash before advancing, avoiding the broken client-import path that surfaced `supabaseUrl is required`
- ✅ Broker OAuth route isolation — branded onboarding now starts Google sign-in through `/auth`, and `/auth` owns callback hydration plus redirecting back to `/b/innov8`, removing the last direct OAuth callback path from the branded portal
- ✅ Same-origin Google OAuth redirects — web sign-in now returns to the active host instead of forcing the canonical marketing domain, preventing successful logins from landing in a logged-out session on a different origin
- ✅ OAuth callback session bootstrap hardening — auth init now preserves the first restored session event during callback hydration instead of dropping back to a logged-out state
- ✅ Auth route OAuth lazy-init hardening — `/auth` now creates the Google sign-in client only when the flow starts, preventing route-load black screens before the sign-in UI can render
- ✅ Auth callback client wait hardening — `/auth` now polls briefly for the backend auth client before failing Google callback hydration, preventing false "still booting" errors when tokens already returned in the URL hash
- ✅ Published auth env fallback — Vite now inlines the cloud backend URL/key/project ID into production builds and the safe backend client can recover from stale client imports, preventing live `/auth` from failing with `supabaseUrl is required`
- ✅ Single-tree auth session handoff — the public `/auth` route and private dashboard routes now share one app-level auth provider, preventing successful Google sign-ins from being re-evaluated as logged-out during the redirect into protected pages
- ✅ Auth bootstrap late-null guard — session restore now preserves a confirmed auth event during slow startup, preventing the dashboard from falling back to `/auth` after Google login while refresh/session recovery is still finishing
- ✅ OAuth callback hydration wait guard — `/auth` now waits for a confirmed restored session before leaving the Google callback route, preventing successful sign-ins from bouncing back to the login form
- ✅ Protected-route OAuth hydration grace window — private routes now pause redirecting to `/auth` briefly after Google callback handoff so restored sessions can hydrate before route guards evaluate
- ✅ Auth bootstrap stable-session retry — provider now rechecks session restoration briefly before concluding the user is logged out, preventing successful Google callbacks from collapsing back to `/auth`
- ✅ Auth hydration single-source fix — route guards now wait for explicit auth hydration state, `/auth` always clears stale local loading flags after callback failures, and branded routes no longer mount a second auth provider that could desync login state
- ✅ Public auth-route chrome isolation — `/auth`, reset-password, public booking, and shared pages no longer mount global dashboard widgets that eagerly touch backend-heavy hooks before public screens render
- ✅ Auth route OAuth lazy-init hardening — `/auth` now lazy-loads the managed Google auth wrapper only when sign-in starts, preventing route-load crashes from eager backend client imports
- ✅ Custom-domain Google OAuth wrapper bypass — `/auth` now calls the managed cloud auth SDK directly instead of the app wrapper that eagerly imported the backend client, avoiding custom-domain sign-in fallbacks to the login form
- ✅ Public route-tree isolation — `/auth`, reset-password, booking, and shared routes now bypass the private route bundle entirely, so dashboard imports can no longer blank public auth screens before first paint
- ✅ Branded route shell lazy-loading — the Innov8 portal is now imported lazily behind Suspense + retry protection so branded bundle-load failures degrade to recovery UI instead of a black screen
- ✅ Branded host root routing — white-label/custom-domain hosts at `/` now resolve through the branded home shell instead of falling through to the public marketing homepage
- ✅ Public-shell auth isolation — marketing routes now boot without auth/backend initialization, preventing homepage white/black screens from stale broken bundles
- ✅ White-label clean URL routing — `/b/:slug` now loads branded public pages directly, with brand detection from either `?brand=` or clean path segments
- ✅ Public brand-route hardening — homepage now ships eagerly while brand lookup lazy-loads the backend client, reducing blank loads from stale chunk/cache mismatches
- ✅ Broker portal bundle isolation — `/b/:slug` now lazy-loads the insurance portal so `/` no longer pulls auth-heavy broker modules into the public startup path
- ✅ Broker auth redirect hardening — invite and broker onboarding signups now return to `/b/innov8` instead of the generic root/dashboard callback path
- ✅ Password reset flow (`/reset-password`)
- ✅ Profiles table (public.profiles)
- ✅ User preferences table (public.user_preferences)
- ✅ Subscription gating (`public.subscriptions`, `check-subscription` edge fn)

### Chat & AI
- ✅ `chat` edge function — LLM-powered chat with tool dispatch
- ✅ `plan-steps` — generates step-by-step guidance
- ✅ `predict-intents` — intent classification
- ✅ `validate-guidance` — step validation
- ✅ `text-to-speech` — ElevenLabs TTS
- ✅ `elevenlabs-conversation-token` — voice agent token provisioning
- ✅ Chat signals table (`chat_signals`) — demand monitoring

### Memory System (4-tier)
- ✅ `behavioral_memory` table — field-level value capture
- ✅ `entities` + `entity_relationships` tables — knowledge graph
- ✅ `memory_summaries` table — compressed context
- ✅ `daily_reports` table — synthesis layer
- ✅ `shared_memory` table — cross-surface sync (extension ↔ web)
- ✅ Edge functions: `sync-memory`, `summarize-memory`, `bridge-memory`, `extract-entities`, `daily-synthesis`, `daily-report`

### CRM (Contacts, Companies, Deals)
- ✅ `contacts`, `companies`, `deals`, `contact_activities` tables — full schema with RLS
- ✅ `/contacts`, `/deals` pages — functional CRUD UI
- ✅ CSV import dialog, company combobox, smart tags, next-best-action widget

### Email Campaigns & Outreach
- ✅ `email_campaigns`, `campaign_contacts`, `email_tracking` tables
- ✅ `email_domains`, `email_identities` — domain/identity management
- ✅ Edge functions: `campaign-runner`, `outreach-draft`, `send-email` (VTB bridge), `validate-emails`, `process-email-queue`, `warmup-mesh`, `sync-outreach-results`, `test-outreach-pipeline`
- ✅ `/campaigns` page — campaign builder + analytics

### Booking / Scheduling
- ✅ `booking_pages`, `booking_availability`, `bookings` tables
- ✅ `process-booking` edge function
- ✅ `/scheduling` management + `/book/:slug` public booking page
- ✅ Auto-create deal on booking

### Creator Reports / Influencer Audit
- ✅ `creator_reports` table
- ✅ `creator-audit`, `batch-creator-reports` edge functions
- ✅ Shared pages (`shared_pages` table, `serve-page` edge fn, `/s/:slug` route)

### Agent System
- ✅ `agent_runs`, `agent_actions`, `agent_workflows` tables
- ✅ `agent_credentials`, `agent_credential_usage` — credential vault
- ✅ `agent_tier_limits` — trust escalation tiers
- ✅ `agent-run` edge function
- ✅ `/agent` page — chat interface + run history
- ✅ `/agent/ops` — operations dashboard

### Career Intelligence
- ✅ 7 edge functions: `career-analyze-resume`, `career-chat`, `career-discovery-chat`, `career-find-recruiters`, `career-generate-roadmap`, `career-generate-why-me`, `career-interview-prep`
- ✅ `/career` page — multi-step career flow
- ✅ Resume upload resilience patch — same-file reselect now re-triggers processing, unsupported binary formats surface explicit guidance instead of silent no-op
- ✅ Resume parser module — supports `.docx`, `.pdf`, and text files, and detects Google Drive shortcut files (`.gdoc`) with explicit “download as .docx/.pdf” guidance
- ✅ Discovery chat attachment wiring — paperclip upload now parses resume content into chat context (no longer a no-op), with immediate skip-to-upload after first interaction

### Wellness / Health Journey
- ✅ 8 tables: `wellness_appointments`, `wellness_contacts`, `wellness_dose_logs`, `wellness_family_comments`, `wellness_family_updates`, `wellness_journal_entries`, `wellness_labs_uploads`, `wellness_medications`, `wellness_people`, `wellness_support_calendar`
- ✅ `/try/wellness` page — full journey companion

### Marketplace
- ✅ `marketplace_agents`, `marketplace_installs` tables
- ✅ `/marketplace` page — browse + install agents
- ✅ Publish agent wizard component

### Product Studio / Storefront
- ✅ `product_listings`, `product_purchases` tables
- ✅ `create-product-checkout`, `fulfill-product-purchase`, `seller-onboarding` edge functions
- ✅ `/products` page

### Social Copilot
- ✅ `social_drafts`, `social_posts`, `social_knowledge_base` tables
- ✅ `social-draft` edge function
- ✅ `/social-copilot` page

### Admin / Governance
- ✅ `/admin/task-review` — 8-tab command center (submissions, pipeline, archives, artifacts, audits, workflows, signals, wedges)
- ✅ `/analytics` — admin analytics
- ✅ `audit_logs`, `task_audit_results`, `task_submissions`, `task_trust_scores` tables
- ✅ `review_items`, `review_sessions` tables
- ✅ `launch_tasks` table + `/launch-command` page

### Extension (Chrome MV3)
- ✅ Content script (5400+ lines) — Shadow DOM overlay, chat panel, step execution engine, Scribe mode
- ✅ Navigation-sticky guidance companion — popup auto-restores and stays visible while navigation guidance is active
- ✅ Session continuity hardening — guidance now restores from goal/steps/chat context (not goal-only) across redirects and tab navigations
- ✅ Auth token bridge hardening — extension now appends `ext_id` during extension login/reauth so Smart Fill recovers auth reliably across redirected sign-in flows
- ✅ Extension token-collision guard — bridged OAuth sessions store access token only (no refresh token reuse across web + extension)
- ✅ PWA registration hardening — production now relies on plugin-managed service-worker updates only, reducing stale cached bundle issues after publish
- ✅ Background service worker — session management, context menus, alarms
- ✅ Popup UI (React-rendered via `ExtensionPopup` component)
- ✅ `ingest-scribe` edge function — passive DOM capture to `shared_memory`
- ✅ `analyze-page`, `analyze-screenshot` edge functions

### Browser Task Profiles
- ✅ `browser_task_profiles` table — domain-triggered automation profiles

---

## Stub / UI-Only Features (no backend wiring)

### Coaching Panel
- ⚠️ `/coach` route exists, `CoachingPanel` component renders — but `generate-tour` edge fn may not be fully integrated
- ⚠️ `tour_definitions` table exists but unclear if populated

### Documents Page
- ⚠️ `/documents` — `sales_documents` table exists but page may be lightly wired

### Session Archive
- ⚠️ `/session-archives` — `session_archives` table + `session-archive` edge fn exist but depth of integration unclear

### Projects Page
- ⚠️ `/projects` — UI shell; no dedicated `projects` table in schema

### Metrics Page  
- ⚠️ `/metrics` — `user_metrics`, `usage_events` tables exist; wiring depth unclear

### Organization Management
- ⚠️ `/org` — `organizations`, `org_members` tables exist; basic CRUD likely wired

### Creation Studio
- ⚠️ `/creations` — `user_creations` table exists; `generate-micro-site` edge fn available

### MCP Server
- ⚠️ `mcp-server` edge function exists — Model Context Protocol endpoint; integration status unclear

---

## Database Schema Summary (87 tables)

| Domain | Tables | Key Columns |
|--------|--------|-------------|
| **Agent** | agent_runs, agent_actions, agent_workflows, agent_credentials, agent_credential_usage, agent_tier_limits | goal, status, plan_json, execution_mode |
| **Memory** | behavioral_memory, entities, entity_relationships, memory_entities, memory_summaries, shared_memory | user_id, type, value, embedding_text |
| **CRM** | contacts, companies, deals, contact_activities | lead_score, tags, stage, value_cents |
| **Email** | email_campaigns, campaign_contacts, email_tracking, email_domains, email_identities, email_send_log, email_send_state, email_unsubscribes, email_unsubscribe_tokens | status, warming_score, autonomy_mode |
| **Booking** | booking_pages, booking_availability, bookings, meeting_recordings | slug, scheduled_time, duration_minutes |
| **Wellness** | wellness_* (10 tables) | user_id, various health/support fields |
| **Social** | social_drafts, social_posts, social_knowledge_base | platform, content, scheduled_at |
| **Commerce** | product_listings, product_purchases, referral_commissions, subscriptions | price_cents, stripe_* |
| **Governance** | audit_logs, task_audit_results, task_submissions, task_trust_scores, launch_tasks, feature_requests, feature_request_votes | action, resource_type, priority |
| **Content** | creator_reports, shared_pages, report_configs, report_feedback | report_markdown, shared_page_slug |
| **User** | profiles, user_preferences, engagement_streaks, pinned_tasks, user_creations, user_email_connections, user_metrics, usage_events | persona, theme, streak |
| **Browser** | browser_task_profiles, coaching_sessions, daily_reports, popular_queries, chat_signals | domain_patterns, trigger_type |
| **Marketplace** | marketplace_agents, marketplace_installs, task_templates, template_activity, task_outputs | template_json, install_count |
| **Org** | organizations, org_members, waitlist | role, status |
| **Infra** | widget_analytics, nudge_notifications, suppressed_emails, mesh_warming_messages, mesh_warming_pairs, client_email_configs, sales_documents, session_archives, tour_definitions, review_items, review_sessions | various |

## Edge Functions (73 total)
See `supabase/functions/` directory. Key clusters:
- **AI/Chat**: chat, plan-steps, predict-intents, validate-guidance, validate-output
- **Career**: career-* (7 functions)
- **Email**: campaign-runner, outreach-draft, send-email (VTB bridge), validate-emails, process-email-queue, warmup-mesh, ingest-email, provision-email-domain, mailcow-admin, sync-outreach-results, test-outreach-pipeline
- **Memory**: sync-memory, summarize-memory, bridge-memory, extract-entities, daily-synthesis, daily-report, contextual-search, semantic-search, index-files
- **Agent**: agent-run, batch-task-audit, planning-context
- **Commerce**: create-checkout, create-product-checkout, fulfill-product-purchase, seller-onboarding, customer-portal, check-subscription
- **Extension**: analyze-page, analyze-screenshot, ingest-scribe, populate-form, glass-widget
- **Social**: social-draft
- **Ecosystem**: ecosystem-sync, generate-ecosystem-summary, hub-handoff-check, heartbeat-nudge

## External Integrations
- **Stripe**: Checkout + customer portal (create-checkout, customer-portal edge fns)
- **ElevenLabs**: Voice agent (elevenlabs-conversation-token)
- **Google**: Calendar sync (google-calendar-sync, gmail-oauth)
- **Resend/InfraMail**: Email sending (via VTB delegation)

## Satellite Projects
| Project | Role | Integration |
|---------|------|-------------|
| **Glass AI Tools** (tools.glassai.dev) | Task DevShop | Stateless iframe tools, postMessage bridge |
| **Virtual Team Builder** (VTB) | Execution Hands | Email/SMS/Voice via VTB_API_KEY |
| **SiteElev8** | Website Audit Tool | Stateless task, results → task_outputs |
| **Greatest Gift** (greatestgift.glassai.dev) | Tribute/Memory Book | Complex task served by Glass AI |

---

*This file is the ecosystem's source of truth for "what exists." Each satellite project should maintain its own `ARCHITECTURE_STATUS.md` following this format.*
| Innov8 branded entry routing | Wired | `/b/innov8` now resolves directly to the broker command center via route slug fallback even before branding lookup completes. |
