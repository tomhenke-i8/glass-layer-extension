# Glass AI — Feature Inventory & Competitive Landscape

> **Last Updated:** 2026-03-15
> **Version:** 1.0
> **Maintainer:** Session-end AI archival process

---

## How to Keep This Document Updated

This document is **automatically maintained** via the session archive system. When a session is archived (via the `session-archive` edge function), include a `feature_inventory_updates` array in the save payload:

```json
{
  "action": "save",
  "feature_inventory_updates": [
    { "action": "add", "category": "CRM", "feature": "Lead Scoring v2", "route": "/contacts", "component": "LeadScoreWidget.tsx", "maturity": "Live" },
    { "action": "update", "feature": "AI Chat", "field": "maturity", "old": "Built", "new": "Live" }
  ]
}
```

These updates are stored in the archive's `metadata.feature_inventory_updates` field for historical tracking. After archiving, tell the AI: **"Update the feature inventory"** to apply the logged diffs to this document.

For a full re-audit from scratch, say: **"Re-audit the feature inventory from scratch."**

---

## Executive Summary

Glass AI is an **AI-powered browser copilot and sales acceleration platform** that combines real-time browsing assistance, CRM, email outreach, agent automation, and behavioral memory into a single product. It operates across three surfaces: **web app**, **Chrome extension**, and **desktop app (Tauri)**.

---

## Feature Categories

### 1. AI Chat & Coaching

| Feature | Route / Component | Maturity | Description | Market Comparables |
|---|---|---|---|---|
| AI Chat | `/chat`, `ChatPage.tsx` | ✅ Live | Streaming AI conversation with file upload support | ChatGPT, Claude, Gemini |
| Floating Chat Panel | `FloatingChatPanel.tsx` | ✅ Live | Persistent chat overlay accessible from any page | Intercom, Drift |
| AI Coaching | `/coach`, `CoachingPanel.tsx` | ✅ Live | Step-by-step guided coaching for browser tasks | No direct comparable |
| Voice Agent | `VoiceAgent.tsx` | 🔨 Built | ElevenLabs-powered voice interaction | Vapi, Play.ai |
| Desktop Coaching | `DesktopCoachingPanel.tsx` | 🔨 Built | Coaching panel optimized for desktop app | — |
| Guide Me Button | `GuideMeButton.tsx` | ✅ Live | One-click contextual guidance trigger | — |

**Edge Functions:** `chat`, `validate-guidance`, `plan-steps`, `text-to-speech`, `elevenlabs-conversation-token`

---

### 2. Browser Intelligence & Memory

| Feature | Route / Component | Maturity | Description | Market Comparables |
|---|---|---|---|---|
| Behavioral Memory | `behavioral_memory` table | ✅ Live | Captures user patterns, form fills, preferences across sites | Mem.ai, Rewind.ai |
| Memory Viewer | `BehavioralMemoryViewer.tsx` | ✅ Live | Browse and manage captured behavioral data | — |
| Entity Extraction | `entities`, `entity_relationships` tables | ✅ Live | Identifies people, companies, topics from browsing | — |
| Memory Summaries | `memory_summaries` table | ✅ Live | Monthly rollups of browsing patterns per domain | — |
| Semantic Search | `SemanticSearchPanel.tsx` | ✅ Live | Natural-language search across memory | Notion AI, Mem.ai |
| PII Redaction | `redact-pii` function | ✅ Live | Automatic masking of sensitive data | — |
| HIPAA Mode | `user_preferences.hipaa_mode` | ✅ Live | Enhanced privacy for healthcare users | — |
| Task Profiles | `browser_task_profiles` table | ✅ Live | Domain-specific automation triggers | — |

**Edge Functions:** `sync-memory`, `summarize-memory`, `bridge-memory`, `extract-entities`, `semantic-search`, `redact-pii`, `predict-intents`, `contextual-search`

---

### 3. Agent Automation

| Feature | Route / Component | Maturity | Description | Market Comparables |
|---|---|---|---|---|
| Agent Builder | `/agent`, `AgentPage.tsx` | ✅ Live | Natural-language goal → multi-step execution plan | AutoGPT, AgentGPT, Lindy.ai |
| Agent Dashboard | `/agent/ops`, `AgentDashboardPage.tsx` | ✅ Live | Monitor running agents, view history | — |
| Workflow Composer | `WorkflowComposer.tsx` | ✅ Live | Visual multi-step workflow builder | Zapier, Make.com |
| Workflow Library | `WorkflowLibrary.tsx` | ✅ Live | Save and reuse workflow templates | — |
| Consent Modal | `ConsentModal.tsx` | ✅ Live | Human-in-the-loop approval for agent actions | — |
| Trust Promotion | `TrustPromotionBanner.tsx` | ✅ Live | Progressive autonomy based on success history | Unique to Glass AI |
| Batch Audit Runner | `BatchAuditRunner.tsx` | ✅ Live | Run audits across multiple targets simultaneously | — |
| Agent Chat Interface | `AgentChatInterface.tsx` | ✅ Live | Conversational agent interaction | — |

**Edge Functions:** `agent-run`, `plan-steps`, `creator-audit`

**Unique Differentiator:** Earned-trust autonomy system (`task_trust_scores` table) — agents earn more freedom based on track record. No competitor does this.

---

### 4. CRM & Sales Pipeline

| Feature | Route / Component | Maturity | Description | Market Comparables |
|---|---|---|---|---|
| Contacts | `/contacts`, `ContactsPage.tsx` | ✅ Live | Contact management with tags, scoring, company linking | HubSpot, Pipedrive, Close |
| Companies | `companies` table | ✅ Live | Company records with industry, size, domain | HubSpot, Salesforce |
| Deals Pipeline | `/deals`, `DealsPage.tsx` | ✅ Live | Kanban deal stages with value tracking | Pipedrive, Close |
| Contact Activities | `contact_activities` table | ✅ Live | Activity timeline per contact | HubSpot |
| Smart Tags | `SmartTagsWidget.tsx` | ✅ Live | AI-suggested contact categorization | — |
| Next Best Action | `NextBestActionWidget.tsx` | ✅ Live | AI-recommended follow-up actions | Salesforce Einstein |
| CSV Import | `CsvImportDialog.tsx` | ✅ Live | Bulk contact import | Standard CRM feature |
| Company Combobox | `CompanyCombobox.tsx` | ✅ Live | Autocomplete company association | — |
| Documents | `/documents`, `DocumentsPage.tsx` | ✅ Live | Sales collateral management | Seismic, Highspot |
| Lead Search | `lead-search` function | ✅ Live | AI-powered lead discovery | Apollo, ZoomInfo |

---

### 5. Email Campaigns & Outreach

| Feature | Route / Component | Maturity | Description | Market Comparables |
|---|---|---|---|---|
| Campaign Manager | `/campaigns`, `CampaignsPage.tsx` | ✅ Live | Multi-step email sequence builder | Instantly, Lemlist, Apollo |
| Campaign Contacts | `campaign_contacts` table | ✅ Live | Lead management within campaigns with status tracking | — |
| Email Domains | `email_domains` table | ✅ Live | Domain setup with DKIM/DMARC verification | Instantly |
| Email Identities | `email_identities` table | ✅ Live | Sending identities with warming scores | Instantly, Smartlead |
| Email Tracking | `email_tracking` table | ✅ Live | Open, click, bounce, complaint tracking | Mailtrack, Yesware |
| Unsubscribe Management | `email_unsubscribes` table | ✅ Live | CAN-SPAM compliance | Standard |
| Outreach Drafts | `OutreachDraftReview.tsx` | ✅ Live | AI-generated personalized outreach | Lavender.ai |
| Email Connections | `EmailConnectionManager.tsx` | ✅ Live | SMTP configuration for sending | — |
| Re-engagement | `campaign_contacts.re_engage_at` | ✅ Live | Automatic re-engagement of cooled leads | — |
| Email Validation | `validate-emails` function | ✅ Live | Pre-send email verification | NeverBounce, ZeroBounce |

**Edge Functions:** `campaign-runner`, `outreach-draft`, `send-email-proxy`, `provision-email-domain`, `ingest-email`, `validate-emails`

---

### 6. Scheduling & Meetings

| Feature | Route / Component | Maturity | Description | Market Comparables |
|---|---|---|---|---|
| Booking Pages | `/scheduling`, `BookingManagementPage.tsx` | ✅ Live | Customizable booking pages with availability | Calendly, Cal.com |
| Public Booking | `/book/:slug`, `PublicBookingPage.tsx` | ✅ Live | Shareable public scheduling links | Calendly |
| Meeting Recordings | `meeting_recordings` table | ✅ Live | Transcript, summary, action items, sentiment | Fireflies.ai, Otter.ai |
| Auto Deal Creation | `booking_pages.auto_create_deal` | ✅ Live | Auto-creates CRM deal from booking | Unique integration |
| Calendar Context | `calendar-context` function | ✅ Live | AI uses calendar for contextual guidance | — |
| Meeting Summary | `meeting-summary` function | ✅ Live | AI-generated meeting summaries | Otter.ai, Fathom |

---

### 7. Reporting & Analytics

| Feature | Route / Component | Maturity | Description | Market Comparables |
|---|---|---|---|---|
| Dashboard | `/dashboard`, `Dashboard.tsx` | ✅ Live | Overview metrics and charts | — |
| Reports | `/reports`, `ReportsPage.tsx` | ✅ Live | Generated daily/weekly reports | — |
| Report Config | `/reports/config`, `ReportConfigPage.tsx` | ✅ Live | Customizable report dimensions and scheduling | — |
| Admin Analytics | `/analytics`, `AdminAnalyticsPage.tsx` | ✅ Live | Admin-level usage analytics | — |
| Daily Synthesis | `daily-synthesis` function | ✅ Live | AI-generated daily activity summaries | — |
| Scribe Activity | `ScribeActivity.tsx` | ✅ Live | Tracks what the AI captured during browsing | — |
| Chat Signal Classification | `chat` edge function, `chat_signals` table | ✅ Live | Real-time classification of user messages into sentiment, feature requests, support requests, and bug reports | Intercom AI, Zendesk |
| Capability Gap Tracking | `chat` edge function, `chat_signals` table | ✅ Live | Auto-detects when users request capabilities beyond Glass AI's current framework (e.g., build apps, send real emails, integrate APIs) and logs them as product development signals | No direct comparable |
| Task Audit System | `/admin/tasks`, `AdminTaskReviewPage.tsx`, `batch-task-audit` function | ✅ Live | Batch audit runner that tests task library inputs vs AI outputs with alignment scoring | No direct comparable |

**Edge Functions:** `daily-report`, `daily-synthesis`, `scheduled-daily-reports`, `batch-task-audit`

---

### 8. Marketplace & Templates

| Feature | Route / Component | Maturity | Description | Market Comparables |
|---|---|---|---|---|
| Agent Marketplace | `/marketplace`, `MarketplacePage.tsx` | ✅ Live | Browse/install community agent templates | GPT Store, Zapier Templates |
| Publish Wizard | `PublishAgentWizard.tsx` | ✅ Live | Publish your own agents to marketplace | — |
| Task Templates | `/templates`, `TaskTemplatesPage.tsx` | ✅ Live | Pre-built task automation templates | — |
| Trending Queries | `TrendingQueries.tsx` | ✅ Live | Popular community searches surfaced as suggestions | — |
| Template Activity | `template_activity` table | ✅ Live | Track template usage patterns | — |

---

### 9. Sharing & Collaboration

| Feature | Route / Component | Maturity | Description | Market Comparables |
|---|---|---|---|---|
| Shared Pages | `/sharing`, `SharingPage.tsx` | ✅ Live | Create and share content pages | Notion shared pages |
| Public Page View | `/s/:slug`, `SharedPageView.tsx` | ✅ Live | Public access to shared content | — |
| Micro-site Generator | `generate-micro-site` function | ✅ Live | AI-generated mini websites | Carrd, Linktree |
| Organizations | `/org`, `OrgManagementPage.tsx` | ✅ Live | Multi-user org management with roles | Standard B2B |
| QR Code Sharing | `QrCodeModal.tsx` | ✅ Live | QR codes for quick sharing | — |

---

### 10. Engagement & Gamification

| Feature | Route / Component | Maturity | Description | Market Comparables |
|---|---|---|---|---|
| Achievements | `/achievements`, `AchievementsPage.tsx` | ✅ Live | Gamified milestone tracking | Duolingo, GitHub |
| Streak Tracker | `StreakTracker.tsx` | ✅ Live | Daily engagement streaks | Duolingo, Snapchat |
| Tier Celebration | `useTierCelebration.ts` | ✅ Live | Animations on tier promotions | — |
| Activity Pulse | `ActivityPulse.tsx` | ✅ Live | Real-time activity indicator | — |
| Progressive Onboarding | `ProgressiveOnboarding.tsx` | ✅ Live | Step-by-step feature discovery | — |
| Setup Checklist | `SetupChecklist.tsx` | ✅ Live | New user guided setup | — |

---

### 11. Platform & Infrastructure

| Feature | Route / Component | Maturity | Description | Market Comparables |
|---|---|---|---|---|
| Chrome Extension | `public/extension/` | ✅ Live | Browser overlay for real-time AI guidance | Sider, Monica AI |
| Desktop App (Tauri) | `src-tauri/` | 🔨 Built | Native desktop app with system tray | — |
| PWA Support | `public/manifest.json`, `public/sw.js` | ✅ Live | Installable progressive web app | — |
| Command Palette | `CommandPalette.tsx` | ✅ Live | Keyboard-first navigation (Cmd+K) | Linear, Raycast |
| Theme System | `ThemeProvider.tsx`, `ThemeToggle.tsx` | ✅ Live | Dark/light mode with system detection | Standard |
| Keyboard Shortcuts | `KeyboardShortcuts.tsx` | ✅ Live | Global keyboard navigation | — |
| Error Boundary | `ErrorBoundary.tsx` | ✅ Live | Graceful error handling | Standard |
| Notification Center | `NotificationCenter.tsx` | ✅ Live | In-app notification management | — |
| Nudge System | `nudge_notifications` table | ✅ Live | Proactive AI nudges based on behavior | — |
| Waitlist | `waitlist` table | ✅ Live | Invite-code gated access | — |

---

### 12. Billing & Subscription

| Feature | Route / Component | Maturity | Description | Market Comparables |
|---|---|---|---|---|
| Plans Page | `/plans`, `PlansPage.tsx` | ✅ Live | Tier comparison (Starter $29, Pro $59, Power $99) | Standard SaaS |
| Stripe Integration | `create-checkout`, `customer-portal` | ✅ Live | Checkout and subscription management | Standard |
| Subscription Gating | `useSubscriptionGating.ts` | ✅ Live | Feature gating based on plan | Standard |
| Billing Page | `/billing`, `BillingPage.tsx` | ✅ Live | Invoice and payment management | Standard |

---

### 13. Privacy & Compliance

| Feature | Component | Maturity | Description |
|---|---|---|---|
| Privacy Policy | `/privacy` | ✅ Live | Legal privacy documentation |
| Terms of Service | `/terms` | ✅ Live | 19-section ToS including AI hallucination disclaimer |
| Data Export | `DataExportSection.tsx` | ✅ Live | GDPR-style data portability |
| PII Masking | `user_preferences.pii_masking` | ✅ Live | Automatic PII redaction |
| HIPAA Mode | `user_preferences.hipaa_mode` | ✅ Live | Healthcare-grade privacy |
| Audit Logs | `audit_logs` table | ✅ Live | Full action audit trail |
| Configurable Retention | `user_preferences.retention_days` | ✅ Live | User-controlled data retention |

---

### 14. Developer & Ecosystem

| Feature | Component | Maturity | Description |
|---|---|---|---|
| MCP Server | `mcp-server` function | ✅ Live | Model Context Protocol for external AI tools |
| Cross-Product Bridge | `CrossProductBridge.tsx` | ✅ Live | Innov8 ecosystem data sharing |
| Widget/Tour System | `glass-widget`, `generate-tour` | ✅ Live | Embeddable onboarding tours for 3rd-party sites |
| Session Archives | `/session-archives` | ✅ Live | Development session history tracking |
| Product Specs | `/specs` | ✅ Live | Technical documentation |

---

## Competitive Positioning Matrix

| Capability | Glass AI | ChatGPT | HubSpot | Apollo | Instantly | Calendly | Lindy.ai |
|---|---|---|---|---|---|---|---|
| AI Chat | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ✅ |
| Browser Copilot | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Behavioral Memory | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| CRM | ✅ | ❌ | ✅ | ✅ | ❌ | ❌ | ❌ |
| Email Campaigns | ✅ | ❌ | ✅ | ✅ | ✅ | ❌ | ❌ |
| Agent Automation | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ✅ |
| Earned Trust System | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Scheduling | ✅ | ❌ | ✅ | ❌ | ❌ | ✅ | ❌ |
| Meeting Intelligence | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Marketplace | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ | ✅ |
| Desktop App | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Privacy Controls | ✅ | ⚠️ | ✅ | ⚠️ | ⚠️ | ✅ | ⚠️ |

---

## Market Opportunity Signals

### Unique Differentiators (No Direct Competitor)
1. **Earned Trust Autonomy** — Progressive agent freedom based on success history
2. **Behavioral Memory + Entity Graph** — Cross-site learning that persists
3. **Browser Copilot → CRM Pipeline** — Browsing intelligence feeds directly into sales pipeline
4. **HIPAA Mode** — Healthcare-ready AI assistant (rare in this space)

### Feature Convergence Opportunity
Glass AI combines capabilities that typically require 4-6 separate SaaS subscriptions:
- **ChatGPT** ($20/mo) — AI chat
- **Apollo** ($49/mo) — Lead search + outreach
- **Instantly** ($30/mo) — Email campaigns
- **Calendly** ($12/mo) — Scheduling
- **Pipedrive** ($14/mo) — CRM
- **Otter.ai** ($16/mo) — Meeting intelligence

**Combined market:** ~$141/mo vs Glass AI Pro at $59/mo

### Gaps to Address
1. **Mobile app** — No native mobile experience yet
2. **Integrations** — Limited third-party connectors vs HubSpot/Zapier ecosystems
3. **Social selling** — No LinkedIn/Twitter integration
4. **Analytics depth** — Basic compared to dedicated analytics tools

---

## Feature Count Summary

| Category | Feature Count |
|---|---|
| AI Chat & Coaching | 6 |
| Browser Intelligence & Memory | 8 |
| Agent Automation | 8 |
| CRM & Sales | 10 |
| Email Campaigns | 10 |
| Scheduling & Meetings | 6 |
| Reporting & Analytics | 9 |
| Marketplace & Templates | 5 |
| Sharing & Collaboration | 5 |
| Engagement & Gamification | 6 |
| Platform & Infrastructure | 10 |
| Billing & Subscription | 4 |
| Privacy & Compliance | 7 |
| Developer & Ecosystem | 5 |
| **Total** | **96** |

---

## Edge Functions (Backend Capabilities): 47

Full list: `agent-run`, `analyze-page`, `analyze-screenshot`, `bridge-memory`, `calendar-context`, `campaign-runner`, `chat`, `check-subscription`, `contextual-search`, `create-checkout`, `creator-audit`, `customer-portal`, `daily-report`, `daily-synthesis`, `ecosystem-sync`, `elevenlabs-conversation-token`, `extract-entities`, `generate-micro-site`, `generate-tour`, `glass-widget`, `heartbeat-nudge`, `hub-handoff-check`, `index-files`, `ingest-email`, `ingest-scribe`, `lead-search`, `log-session`, `mcp-server`, `meeting-summary`, `outreach-draft`, `plan-steps`, `populate-form`, `predict-intents`, `process-booking`, `provision-email-domain`, `redact-pii`, `scheduled-daily-reports`, `semantic-search`, `send-email-proxy`, `serve-page`, `session-archive`, `summarize-memory`, `sync-memory`, `text-to-speech`, `validate-emails`, `validate-guidance`, `validate-invite`

---

## Database Tables: 40+

See `src/integrations/supabase/types.ts` for full schema.

---

*To update this document, tell the AI: "Update the feature inventory" at the end of any development session.*
