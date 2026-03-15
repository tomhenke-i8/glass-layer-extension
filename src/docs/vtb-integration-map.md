# Virtual Team Builder (VTB) Integration Map

> **Architecture Decision**: Glass AI is the **brain** (AI reasoning, planning, user interface). VTB is the **hands and feet** (email sending, SMS, social posting, voice calls, campaign execution, compliance). Glass AI delegates execution to VTB via cross-project edge function calls.

---

## VTB Supabase Project

- **Project ID**: ymfmhegglhbibszrnhug
- **Base URL**: `https://ymfmhegglhbibszrnhug.supabase.co`
- **Secrets Required in Glass AI**:
  - `VTB_SUPABASE_URL` → `https://ymfmhegglhbibszrnhug.supabase.co`
  - `VTB_SERVICE_ROLE_KEY` → VTB's service role key (for cross-project calls)

---

## VTB Edge Functions — Capabilities Inventory

### 📧 Email (Outbound)
| Function | What It Does |
|----------|-------------|
| `send-email` | Full email delivery engine. Dual-channel: **InfraMail SMTP** (cold outreach via warming pool) or **Resend API** (transactional). Auto-rotates blacklisted domains. Appends unsubscribe footer. Compliance gate built-in. Supports attachments, threading (In-Reply-To/References), per-agent signatures. |
| `campaign-runner` | Autonomous multi-step drip campaigns. Timezone-aware send windows (8:30 AM–4:00 PM recipient-local). Smart throttling (pauses if open rate < 15%). Lurker detection (2x cadence for openers who don't reply). Sunset policy (auto-archive after 3 unanswered sends with 0 opens). Cross-campaign dedup. Mailbox rotation across promoted warming pool identities. |
| `campaign-followup` | Handles follow-up sequences within campaigns. |
| `campaign-nurture` | Long-term nurture sequences for cooled leads. |
| `validate-emails` | Email validation before sending. |

### 📧 Email (Inbound)
| Function | What It Does |
|----------|-------------|
| `receive-email` | Resend webhook receiver. Routes inbound emails to correct agent by email address matching. Auto-creates contacts from unknown senders. Thread dedup. Warming pool routing. Inbound task detection (e.g., "Every week, send me a report" → auto-creates recurring task). 5-minute response deadline for new inbound leads. |
| `auto-reply` | AI-powered auto-response for agent inbox items. |

### 📱 SMS
| Function | What It Does |
|----------|-------------|
| `send-sms` | Twilio SMS delivery. E.164 normalization. TCPA compliance gate (strict liability — blocks on compliance service failure). Messaging Service SID support for A2P 10DLC. Activity logging + campaign touchpoint tracking. |
| `receive-sms` | Inbound SMS webhook handler. |

### 🐦 Social Media (X/Twitter)
| Function | What It Does |
|----------|-------------|
| `post-to-x` | Full OAuth 1.0a tweet posting. Rate limiting: 8 posts/day max, 30-min minimum interval. Topic dedup: blocks if 3+ keyword overlap with posts in last 7 days. Supports replies (in_reply_to_tweet_id). Dry-run mode. Logs to autonomous_actions ledger. |
| `daily-trends-post` | Automated daily trend analysis → tweet generation. |

### 📞 Voice Calls
| Function | What It Does |
|----------|-------------|
| `initiate-voice-call` | ElevenLabs conversational AI + Twilio outbound calling. Dynamic variables (contact name, company, purpose). Voicemail script generation. TCPA compliance gate. Call record tracking in `voice_calls` table. |
| `receive-voice-call` | Inbound voice call webhook handler. |
| `voice-call-webhook` | Twilio voice status callbacks. |
| `twilio-voice-status` | Call completion status tracking. |

### 🛡️ Compliance & Deliverability
| Function | What It Does |
|----------|-------------|
| `compliance-check` | Unified compliance gate for all channels (email, SMS, voice). Checks unsubscribe lists, .gov/.edu/.mil suppression, TCPA consent, state calling hours, contact preferences. |
| `check-domain-blacklists` | Domain health monitoring for sending domains. |
| `unsubscribe` | One-click unsubscribe handler (CAN-SPAM compliant). |

### 📬 Email Warmup Infrastructure
| Function | What It Does |
|----------|-------------|
| `warmup-orchestrator` | Master warmup coordinator for new sending identities. |
| `warmup-scheduler` | Schedules warmup sends across identities. |
| `warmup-internal-loop` | Internal warmup email exchange between pool identities. |
| `warmup-reply` | Auto-replies in warmup threads to build reputation. |
| `warmup-health-monitor` | Monitors warmup progress and deliverability signals. |
| `warmup-followup` | Follow-up warmup sequences. |
| `warmup-import-targets` | Import external warmup targets. |
| `warmup-factory` | Bulk identity provisioning. |
| `warmup-status` | Warmup pool status dashboard data. |
| `warmup-weekly-summary` | Weekly warmup progress report. |
| `start-warmup` | Initiates warmup for a new identity. |
| `provision-email-domain` | DNS setup for new sending domains. |
| `provision-mailbox` | Creates new mailbox identities. |
| `inframail-sync` | Syncs with InfraMail SMTP provider. |

### 🤖 Agent Infrastructure
| Function | What It Does |
|----------|-------------|
| `agent-run` | VTB's own agent execution engine. |
| `agent-chat` | Agent chat interface. |
| `agent-heartbeat` | Cron-driven task executor for recurring agent tasks. |
| `agent-standup` | Daily agent standup summaries. |
| `agent-self-optimize` | Agent self-improvement based on performance data. |
| `agent-strategy-evolve` | Strategic planning evolution. |

### 🔍 Research & Intelligence
| Function | What It Does |
|----------|-------------|
| `research-contact` | Deep contact research (LinkedIn, web presence). |
| `research-missing-contacts` | Finds missing contact info. |
| `competitive-gap-scanner` | Competitor analysis. |
| `ai-trend-scout` | AI/industry trend monitoring. |
| `check-intent-signals` | Buyer intent signal detection. |
| `scrub-contacts` | Contact list cleaning. |

### 📊 Other
| Function | What It Does |
|----------|-------------|
| `generate-proposal` | AI proposal generation. |
| `generate-document-pdf` | PDF document creation. |
| `send-document` | Document delivery. |
| `meeting-reminders` | Calendar meeting reminders. |
| `meeting-to-actions` | Meeting notes → action items. |
| `content-engine` | Content generation engine. |
| `google-ads-manager` | Google Ads management. |
| `booking-api` | Booking/scheduling API. |
| `ops-monitor` | Operational health monitoring. |

---

## How Glass AI Calls VTB

### Pattern: Cross-Project Edge Function Call

```typescript
// In Glass AI's agent-run or any edge function:
const vtbUrl = Deno.env.get("VTB_SUPABASE_URL");
const vtbKey = Deno.env.get("VTB_SERVICE_ROLE_KEY");

const response = await fetch(`${vtbUrl}/functions/v1/send-email`, {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    "Authorization": `Bearer ${vtbKey}`,
  },
  body: JSON.stringify({
    to: "recipient@example.com",
    subject: "Hello from Glass AI",
    body: "<p>Email content</p>",
    employee_id: "glass-ai-shared-pool", // or specific VTB employee ID
    user_id: userId,
    from_name: "Glass AI Agent",
  }),
});
```

### What NOT to Rebuild in Glass AI

- ❌ SMTP/Resend email delivery → Use VTB `send-email`
- ❌ Twilio SMS → Use VTB `send-sms`
- ❌ Twitter/X OAuth posting → Use VTB `post-to-x`
- ❌ ElevenLabs voice calls → Use VTB `initiate-voice-call`
- ❌ Campaign drip sequences → Use VTB `campaign-runner`
- ❌ Compliance checking → Use VTB `compliance-check`
- ❌ Email warmup infrastructure → Already running in VTB
- ❌ Inbound email/SMS routing → VTB handles via webhooks

### What Glass AI DOES Own

- ✅ AI reasoning and planning (agent-run brain)
- ✅ Browser extension context and guidance
- ✅ User-facing chat and coaching
- ✅ CRM contacts/deals/companies (local to Glass AI)
- ✅ Session memory and behavioral tracking
- ✅ Creator audit and outreach draft generation
- ✅ Dashboard and reporting UI
- ✅ Marketplace and workflow builder

---

## VTB Secrets (Already in VTB, NOT needed in Glass AI)

These are configured in VTB's project and used by its own edge functions:
- `TWITTER_CONSUMER_KEY` / `TWITTER_CONSUMER_SECRET`
- `TWITTER_ACCESS_TOKEN` / `TWITTER_ACCESS_TOKEN_SECRET`
- `TWILIO_ACCOUNT_SID` / `TWILIO_AUTH_TOKEN` / `TWILIO_PHONE_NUMBER` / `TWILIO_MESSAGING_SERVICE_SID`
- `ELEVENLABS_API_KEY` / `ELEVENLABS_AGENT_ID` / `ELEVENLABS_PHONE_NUMBER_ID`
- `RESEND_API_KEY`
- `FROM_EMAIL_DOMAIN` (innov8.healthcare)

Glass AI only needs `VTB_SUPABASE_URL` and `VTB_SERVICE_ROLE_KEY` to call any VTB function.

---

## Existing Bridge Points

1. **`send-email-proxy`** (Glass AI): Already has "managed" mode that routes through VTB's `send-email`. Needs `VTB_SUPABASE_URL` + `VTB_SERVICE_ROLE_KEY` secrets to be set.

2. **`agent-run`** (Glass AI): Has skill definitions for `email_send`, `social_post`, `voice_call` that should delegate to VTB functions.

3. **`shared_memory` table**: Cross-project memory sync via `ecosystem-sync` / `sync-memory` / `bridge-memory` edge functions.

---

## Action Items to Complete Wiring

1. ✅ Document VTB capabilities (this file)
2. 🔲 Set `VTB_SUPABASE_URL` secret in Glass AI
3. 🔲 Set `VTB_SERVICE_ROLE_KEY` secret in Glass AI
4. 🔲 Update Glass AI `agent-run` skill handlers to delegate to VTB endpoints
5. 🔲 Verify `send-email-proxy` managed mode works end-to-end

---

*Last updated: 2026-03-15*
