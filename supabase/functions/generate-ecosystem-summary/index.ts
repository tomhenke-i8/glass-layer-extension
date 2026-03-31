import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const sb = createClient(supabaseUrl, serviceKey);

    // Gather live stats from the database
    const [
      { count: sessionCount },
      { count: memoryCount },
      { count: contactCount },
      { count: dealCount },
      { count: campaignCount },
      { count: workflowCount },
      { count: reportCount },
      { count: entityCount },
      { count: bookingCount },
      { count: profileCount },
    ] = await Promise.all([
      sb.from("coaching_sessions").select("*", { count: "exact", head: true }),
      sb.from("behavioral_memory").select("*", { count: "exact", head: true }),
      sb.from("contacts").select("*", { count: "exact", head: true }),
      sb.from("deals").select("*", { count: "exact", head: true }),
      sb.from("email_campaigns").select("*", { count: "exact", head: true }),
      sb.from("agent_workflows").select("*", { count: "exact", head: true }),
      sb.from("creator_reports").select("*", { count: "exact", head: true }),
      sb.from("entities").select("*", { count: "exact", head: true }),
      sb.from("bookings").select("*", { count: "exact", head: true }),
      sb.from("profiles").select("*", { count: "exact", head: true }),
    ]);

    const now = new Date().toISOString().slice(0, 10);

    const markdown = `# Glass AI Ecosystem Summary

**Auto-generated:** ${now} | **Users:** ${profileCount ?? 0} | **Sessions:** ${sessionCount ?? 0} | **Memory entries:** ${memoryCount ?? 0}

---

## What Glass AI Is

Glass AI is a browser-native AI productivity platform that watches how you work on the web and learns to help you do it better. Unlike conventional AI tools that require you to leave your workflow, copy-paste context, or learn new interfaces, Glass AI operates as an invisible layer on top of your existing browser activity — observing, remembering, and acting on your behalf with increasing autonomy over time.

The name "Glass" reflects the core design philosophy: the AI should be transparent, unobtrusive, and see-through — present when needed, invisible when not.

---

## The Three-Project Architecture

### 1. Glass AI — The Brain (glassai.dev)

The central intelligence hub. Handles reasoning and orchestration, behavioral memory, CRM and relationship management, Career Intelligence, the agent system with earned-trust, daily synthesis, and semantic search (Second Brain).

**Surfaces:** Web application (React/Vite/Tailwind), Chrome Extension, Desktop Application (Tauri).

### 2. Virtual Team Builder — The Hands

The execution and outbound layer. Handles email infrastructure (InfraMail, Resend), outbound campaigns, voice capabilities (ElevenLabs, Twilio), social channel management, and meeting intelligence.

### 3. tools.glassai.dev — The Toolkit

Lightweight, stateless surface for specialized analysis tools: SiteElev8, creator audit reports, and batch processing.

---

## Live Platform Stats

| Metric | Count |
|--------|-------|
| Registered users | ${profileCount ?? 0} |
| Coaching sessions | ${sessionCount ?? 0} |
| Behavioral memory entries | ${memoryCount ?? 0} |
| CRM contacts | ${contactCount ?? 0} |
| Active deals | ${dealCount ?? 0} |
| Email campaigns | ${campaignCount ?? 0} |
| Agent workflows | ${workflowCount ?? 0} |
| Creator reports | ${reportCount ?? 0} |
| Knowledge entities | ${entityCount ?? 0} |
| Bookings | ${bookingCount ?? 0} |

---

## What Makes Glass AI Different

- **Browser-Level Moat** — operates at the browser level, not the API level. Works with any website without needing platform integrations.
- **Earned Trust Model** — progressive autonomy from Suggest → Confirm → Auto-execute, earned per-domain and per-action-type.
- **Plan Preview (Productive Friction)** — shows a structured plan before generating output so users can review and adjust.
- **Brand Auto-Ingestion** — automatically detects and respects a site's visual identity during analysis.
- **Behavioral Memory** — remembers how you work across sessions with explicit consent.
- **No Copy-Paste Workflow** — operates directly in the browser context where work happens.

---

## Core Capabilities

### For Individuals
- Task coaching, smart form filling, writing assistance, career intelligence, daily productivity reports, Second Brain search.

### For Professionals
- CRM and pipeline management, email campaign automation, booking and scheduling, meeting intelligence, creator/influencer analysis, agent workflows.

### For Teams and Agencies
- Batch report generation, marketplace, org management, white-label reports.

---

## Technical Architecture

- **Frontend:** React 18, Vite, TypeScript, Tailwind CSS, shadcn/ui, Framer Motion
- **Backend:** Supabase (PostgreSQL, Edge Functions, Auth, Storage, Realtime)
- **AI Models:** Multi-provider via Lovable AI (Gemini, GPT-5 family) — no API keys required
- **Desktop:** Tauri 2.0 (Rust-based, cross-platform)
- **Extension:** Chrome Manifest V3
- **Email:** InfraMail, Resend, Mailcow
- **Voice:** ElevenLabs, Twilio
- **Search:** Firecrawl, semantic vector search

---

## Monetization

| Tier | Price | Target |
|------|-------|--------|
| Free | $0/mo | Individual users |
| Pro | $29/mo | Power users |
| Business | $79/mo | Professionals |
| Enterprise | Custom | Organizations |

Additional: Marketplace commissions, creator report sales, API access.

---

## Growth Strategy

- **Viral Loop ("Remix")** — every output includes attribution with a link
- **Free Tools as Top-of-Funnel** — tools.glassai.dev offers free website audits
- **Chrome Extension Distribution** — Chrome Web Store as acquisition channel
- **Community and Marketplace** — user-created agent workflows create network effects

---

*This summary is auto-generated and reflects live platform data as of ${now}.*
`;

    return new Response(JSON.stringify({ markdown, generated_at: now }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
