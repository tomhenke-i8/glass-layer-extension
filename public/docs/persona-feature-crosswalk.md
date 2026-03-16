# Glass AI — Persona Feature Crosswalk

Last updated: March 2026

## Three Modes

| Mode | Tagline | AI Tone | Sidebar Style |
|------|---------|---------|---------------|
| **Personal** | "Glass helps you live better" | Warm | Standard, purple accent |
| **Professional** | "Glass helps you work better" | Efficient | Standard, teal accent |
| **OpenClaw** | "The full engine, no guardrails hidden" | Technical | Monospace, dark, red accents |

## Core Navigation (Always Visible)

| Route | Personal | Professional | OpenClaw |
|-------|----------|-------------|----------|
| `/dashboard` | Home | Dashboard | Command Center |
| `/contacts` | Friends & Family | Contacts (CRM) | Entities |
| Primary Tasks | My Creations → `/creations` | Tasks → `/agent` | Agent Runs → `/agent` |
| `/scheduling` | Calendar | Calendar | Scheduler |
| `/chat` | Ask Glass | Chat | Terminal |

## Tools Group (Visible when Pro Mode is on)

| Route | Personal | Professional | OpenClaw |
|-------|----------|-------------|----------|
| `/plans` | ✅ Visible (not gated) | ✅ Plans | ✅ Plans |
| `/campaigns` | 🔒 **Gated** → "Switch to Professional" | ✅ Outreach | ✅ Outreach |
| `/deals` | 🔒 **Gated** → "Switch to Professional" | ✅ Pipeline | ✅ Pipeline |
| `/documents` | ✅ Files | ✅ Files | ✅ Files |
| `/templates` | ✅ Templates | ✅ Templates | ✅ Templates |
| `/marketplace` | ✅ Marketplace | ✅ Marketplace | ✅ Marketplace |
| `/followups` | ✅ Follow-ups | ✅ Follow-ups | ✅ Follow-ups |
| `/chat` | ✅ Ask Glass | ✅ Chat | ✅ Terminal |
| `/coach` | ✅ Companion | ✅ Companion | ✅ Companion |

## Creations (Personal-native)

| Route | Personal | Professional | OpenClaw |
|-------|----------|-------------|----------|
| `/creations` | ✅ **Native** | 🔒 **Gated** → "Switch to Personal" | ✅ Bypass |

## Insights Group

| Route | Personal | Professional | OpenClaw |
|-------|----------|-------------|----------|
| `/sessions` | ✅ History | ✅ History | ✅ History |
| `/reports` | ✅ Reports | ✅ Reports | ✅ Reports |
| `/agent/ops` | ✅ Agent Ops | ✅ Agent Ops | ✅ Agent Ops |
| `/analytics` | ✅ Analytics | ✅ Analytics | ✅ Analytics |
| `/achievements` | ✅ Milestones | ✅ Milestones | ✅ Milestones |

## Account Group

| Route | Personal | Professional | OpenClaw |
|-------|----------|-------------|----------|
| `/settings` | ✅ Settings | ✅ Settings | ✅ Config |
| `/billing` | ✅ Billing | ✅ Billing | ✅ Billing |
| `/org` | ✅ Team | ✅ Team | ✅ Team |
| `/launch-command` | ✅ Launch HQ | ✅ Launch HQ | ✅ Launch HQ |
| `/download` | ✅ Get the App | ✅ Get the App | ✅ Get the App |
| `/sharing` | ✅ Sharing | ✅ Sharing | ✅ Sharing |
| `/extension` | ✅ Extension | ✅ Extension | ✅ Extension |
| `/roadmap` | ✅ Roadmap | ✅ Roadmap | ✅ Roadmap |

## UI Behavior Differences

| Behavior | Personal | Professional | OpenClaw |
|----------|----------|-------------|----------|
| Pro Mode default | **Off** (Simple view) | **On** (Advanced) | **On** (Full Access) |
| Pro Mode toggle label | Simple ↔ Advanced | Simple ↔ Advanced | Simple ↔ Full Access |
| OpenClaw sees all gates? | N/A | N/A | ✅ Yes, bypasses all |

## Notes

- **PersonaGate** component wraps gated pages and shows a friendly "Switch to [mode]" prompt
- OpenClaw is the superuser mode — all gates are bypassed
- The Pro Mode toggle (Simple vs Advanced) controls sidebar group visibility but is independent of persona gating
- Features like Plans, Follow-ups, Coach are currently **ungated** — available to all personas
