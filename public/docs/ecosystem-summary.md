# Glass AI Ecosystem Summary

**Last updated:** March 18, 2026

---

## What Glass AI Is

Glass AI is a browser-native AI productivity platform that watches how you work on the web and learns to help you do it better. Unlike conventional AI tools that require you to leave your workflow, copy-paste context, or learn new interfaces, Glass AI operates as an invisible layer on top of your existing browser activity — observing, remembering, and acting on your behalf with increasing autonomy over time.

The name "Glass" reflects the core design philosophy: the AI should be transparent, unobtrusive, and see-through — present when needed, invisible when not.

---

## The Three-Project Architecture

The Glass AI ecosystem is composed of three interconnected projects, each with a distinct role:

### 1. Glass AI — The Brain (glassai.dev)

The central intelligence hub. This is the primary product users interact with. It handles:

- **Reasoning and orchestration** — receives user goals, plans multi-step approaches, and coordinates execution
- **Behavioral memory** — captures values, preferences, and patterns from browsing activity (e.g., preferred form fill data, writing style, brand guidelines)
- **CRM and relationship management** — contacts, companies, deals, email campaigns, and booking management
- **Career Intelligence** — resume analysis, recruiter discovery, interview prep, skills roadmaps, and personalized outreach generation
- **Agent system** — autonomous task execution with an earned-trust model that graduates from "suggest" to "auto-execute" based on user confidence
- **Daily synthesis** — AI-generated daily reports summarizing activity, suggesting automations, and surfacing tools
- **Semantic search (Second Brain)** — indexes all captured knowledge for natural-language retrieval across sessions

**Surfaces:**
- Web application (React/Vite/Tailwind, hosted on Lovable)
- Chrome Extension (browser overlay with real-time page analysis and coaching)
- Desktop Application (Tauri-based, with system tray, global hotkeys, and screen overlay)

### 2. Virtual Team Builder — The Hands

The execution and outbound layer. VTB handles everything that requires reaching out to the external world:

- **Email infrastructure** — domain provisioning, DKIM/DMARC configuration, mailbox warming, and send scheduling via InfraMail and Resend
- **Outbound campaigns** — multi-step email sequences with reply classification, re-engagement logic, and booking integration
- **Voice capabilities** — conversational AI via ElevenLabs and Twilio for phone-based outreach
- **Social channel management** — draft generation, scheduling, and cross-platform posting
- **Meeting intelligence** — recording transcription, AI summaries, action item extraction, and automated follow-up drafting

VTB operates as Glass AI's execution arm — Glass AI decides what to do, VTB does it.

### 3. tools.glassai.dev — The Toolkit

A lightweight, stateless surface for specialized analysis tools that can operate independently:

- **SiteElev8** — website audit and improvement recommendations
- **Creator audit reports** — influencer/creator analysis with shareable report pages
- **Batch processing** — bulk report generation for agencies and teams

The Toolkit serves as both a standalone value proposition (free tools that demonstrate Glass AI's capabilities) and a top-of-funnel acquisition channel.

---

## What Makes Glass AI Different

### Browser-Level Moat
Glass AI operates at the browser level, not the API level. It doesn't need platforms to offer integrations — it can observe and interact with any website. This means it works with tools that have no API, legacy systems, internal portals, and competitor products that would never willingly integrate.

### Earned Trust Model
Unlike tools that are either fully manual or fully autonomous, Glass AI uses a progressive trust system:

1. **Suggest** — AI recommends actions, user executes manually
2. **Confirm** — AI prepares actions, user approves with one click
3. **Auto-execute** — AI acts independently within defined boundaries

Trust is earned per-domain and per-action-type based on success history, not granted globally. Users can revoke trust at any level at any time.

### Plan Preview (Productive Friction)
Before generating any output, Glass AI shows users a structured plan: the approach it will take, the dimensions it will evaluate, and the verification criteria it will use. Users review and adjust before the AI proceeds. This transforms AI interaction from "type and hope" into "type, review the plan, adjust, then generate."

### Brand Auto-Ingestion
When analyzing any website, Glass AI automatically detects and ingests the site's visual identity — colors, fonts, logos, and design patterns. All subsequent analysis and generation is anchored in the actual brand, not generic AI defaults.

### Behavioral Memory
Glass AI remembers how you work across sessions. Form values, writing preferences, frequently visited domains, preferred tools, communication style — all captured with explicit consent and used to personalize every interaction.

### No Copy-Paste Workflow
Traditional AI tools require users to copy context from their work environment, paste it into the AI, get a response, and paste it back. Glass AI eliminates this by operating directly in the browser context where the work happens.

---

## Core Capabilities

### For Individuals

- **Task coaching** — step-by-step guidance for complex web tasks (filing forms, configuring tools, navigating workflows)
- **Smart form filling** — auto-populates forms using behavioral memory
- **Writing assistance** — contextual writing help that matches your established style
- **Career intelligence** — resume analysis, job market insights, recruiter discovery, interview preparation
- **Daily productivity reports** — AI-generated synthesis of your browsing activity with actionable suggestions
- **Second Brain search** — ask questions about anything you've previously encountered online

### For Professionals

- **CRM and pipeline management** — contacts, companies, deals, and activity tracking
- **Email campaign automation** — multi-step outbound sequences with warming, tracking, and reply classification
- **Booking and scheduling** — public booking pages with calendar integration and automated reminders
- **Meeting intelligence** — transcription, summaries, action items, and follow-up drafts
- **Creator/influencer analysis** — detailed audit reports for marketing and partnership decisions
- **Agent workflows** — composable multi-step automations that chain actions across websites

### For Teams and Agencies

- **Batch report generation** — bulk creator audits and website analyses
- **Marketplace** — publish and share custom agent workflows
- **Org management** — team member administration with role-based access
- **White-label reports** — shareable report pages with custom branding

---

## Technical Architecture

- **Frontend:** React 18, Vite, TypeScript, Tailwind CSS, shadcn/ui, Framer Motion
- **Backend:** Supabase (PostgreSQL, Edge Functions, Auth, Storage, Realtime)
- **AI Models:** Multi-provider via Lovable AI (Gemini, GPT-5 family) — no API keys required
- **Desktop:** Tauri 2.0 (Rust-based, cross-platform)
- **Extension:** Chrome Manifest V3 with content script injection
- **Email Infrastructure:** InfraMail (domain provisioning), Resend (transactional), Mailcow (self-hosted option)
- **Voice:** ElevenLabs (conversational AI), Twilio (telephony)
- **Search:** Firecrawl (web scraping), semantic vector search via Supabase

---

## Monetization

Glass AI uses a four-tier subscription model:

| Tier | Price | Target |
|------|-------|--------|
| **Free** | $0/mo | Individual users exploring AI productivity |
| **Pro** | $29/mo | Power users wanting full agent capabilities |
| **Business** | $79/mo | Professionals needing CRM, campaigns, and team features |
| **Enterprise** | Custom | Organizations requiring dedicated support and customization |

Additional revenue streams:
- **Marketplace commissions** — percentage of paid agent workflow sales
- **Creator report sales** — one-time purchase of detailed influencer audit reports
- **API access** — programmatic access to Glass AI capabilities for developers

---

## Growth Strategy

### Viral Loop ("Remix")
Every report, workflow, or analysis generated by Glass AI includes a "Powered by Glass AI" attribution with a link. Recipients who click through see the output and are prompted to create their own — creating an organic acquisition loop.

### Free Tools as Top-of-Funnel
tools.glassai.dev offers free website audits and creator analyses. Users who find value in the free tools are naturally guided toward the full Glass AI platform for deeper capabilities.

### Chrome Extension Distribution
The Chrome Web Store provides a massive distribution channel. The extension delivers immediate value (page analysis, form filling, task coaching) while introducing users to the broader ecosystem.

### Community and Marketplace
User-created agent workflows published to the marketplace create a network effect — more workflows attract more users, who create more workflows.

---

## Current Status (March 2026)

- Web application: Live and functional with full feature set
- Chrome Extension: Published and operational
- Desktop application: Tauri build configured, in testing
- CRM and campaigns: Fully implemented with email infrastructure
- Career Intelligence: Complete with all sub-features
- Agent system: Operational with earned-trust progression
- Marketplace: Framework in place, building creator community
- Brand auto-ingestion and Plan Preview: Just implemented

---

## Key Links

- **Glass AI:** https://glassai.dev
- **Tools:** https://tools.glassai.dev
- **Chrome Extension:** Available on Chrome Web Store
- **Documentation:** Available within the application at /docs routes
