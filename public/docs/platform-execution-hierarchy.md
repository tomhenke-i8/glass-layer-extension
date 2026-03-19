# Glass AI — Platform Execution Hierarchy

## Overview

Glass AI follows a four-tier execution hierarchy that governs how work flows from atomic actions through to deployed, multi-person projects. This document is the canonical reference for how tasks, creations, and projects relate to each other.

---

## The Four Tiers

```
┌─────────────────────────────────────────────────────────┐
│  Tier 4: PROJECTS (Control Room)                        │
│  Deployed creations with active lifecycles               │
│  • Participant tracking, messaging, monitoring           │
│  • Lives at /projects                                    │
├─────────────────────────────────────────────────────────┤
│  Tier 3: CREATIONS (Workshop)                            │
│  Artifacts produced by tasks, refined iteratively        │
│  • Storyboards, plans, tributes, campaigns               │
│  • Lives at /creations                                   │
├─────────────────────────────────────────────────────────┤
│  Tier 2: TASK CHAINING                                   │
│  Sequential execution: output of Task A → input of B    │
│  • Orchestrated by the Task Workspace                    │
│  • Enables complex multi-step workflows                  │
├─────────────────────────────────────────────────────────┤
│  Tier 1: TASKS / ACTIONS (Atomic Units)                  │
│  Mini-programs that take input and produce output        │
│  • AI-driven or form-based                               │
│  • Native tasks or external tools                        │
│  • Quick actions are pre-configured tasks                │
└─────────────────────────────────────────────────────────┘
```

---

## Tier 1: Tasks / Actions

Tasks are the atomic building blocks. Each task is a **mini-program** that:
- Accepts defined inputs (text, URLs, files, selections)
- Performs a function (AI reasoning, data processing, form submission)
- Produces a defined output (markdown, JSON, PDF URL, structured data)

### Types of Tasks

| Type | Description | Example |
|------|-------------|---------|
| **Native Task** | Built into Glass AI | "Summarize this article" |
| **External Tool** | Hosted by satellite projects | SiteElev8 website audit |
| **Quick Action** | Pre-configured task with fixed goal | "Find a better deal" |
| **Standalone App Entry** | Complex app surfaced as a task | Greatest Gift setup wizard |

### Key Principle: Unified Interface

From the user's perspective, **all tasks look and feel the same** regardless of backend complexity. A simple "summarize text" task and a complex "configure Greatest Gift tribute" task both appear as items in the task library with an intake form, execution, and output.

This means standalone apps (Greatest Gift, SiteElev8, etc.) are experienced as tasks with custom UIs. The entry point is always a task — the complexity is hidden behind it.

---

## Tier 2: Task Chaining

Tasks can be sequenced so the output of one feeds into the next:

```
Task A (Gather info) → Task B (Generate draft) → Task C (Attach campaign)
```

### Chaining Rules
- Each task in the chain receives the prior task's output as context
- Users approve each step (human-in-the-loop)
- Chains can be saved as reusable **workflows**
- Any task — native or external — can participate in a chain
- Automation agents (email campaigns, reminders) can be attached as chain steps

### Example Chain: Tribute Launch
1. **Configure Tribute** → collect honoree name, theme, questions
2. **Generate Invitation** → AI drafts personalized invite copy
3. **Attach Email Campaign** → sets up drip sequence to participants
4. **Launch** → deploys as a live Project

---

## Tier 3: Creations (The Workshop)

**Location**: `/creations` — "My Creations"

Creations are the **artifacts produced by tasks**. This is the solo workspace where users build, iterate, and refine before involving others.

### What Lives Here
- Storyboards, plans, scripts, reports
- Draft tributes (before launch)
- Configured products (before deployment)
- Saved task outputs worth keeping
- Frequently-used task configurations

### Behaviors
- Users can **edit/continue** any creation by reopening it in the Task Workspace
- Creations have **no external lifecycle** — they don't involve other people yet
- The "My Tasks" tab shows saved workflows and their automation status
- Creations are personal — they belong to the user who made them

---

## Tier 4: Projects (The Control Room)

**Location**: `/projects` — "My Projects"

Projects are **deployed creations with active lifecycles**. A creation becomes a project when it involves other people or requires ongoing management.

### What Lives Here
- Launched tributes with participant tracking
- Active email campaigns with open/reply metrics
- Events with RSVP management
- Any multi-person initiative requiring communication and monitoring

### The Launch Transition

The key lifecycle moment is when a Creation becomes a Project:

```
Creation (solo, draft) → [Launch] → Project (live, multi-person)
```

This transition:
- Creates a project record with lifecycle metadata
- Activates any attached automation (campaigns, reminders)
- Enables the participant management UI
- Begins tracking metrics (signups, contributions, etc.)

### Project Lifecycle Stages
1. **Create** → Build and configure in Creations
2. **Launch** → Deploy to Projects
3. **Invite** → Bring in participants
4. **Contribute** → Participants engage
5. **Monitor** → Track progress and metrics
6. **Communicate** → Message participants (group or 1:1)
7. **Deliver** → Complete the project's goal

### One-Time Task History

Even simple, one-time tasks appear in Projects as **history entries** so users can see what occurred. These don't have active lifecycles — they're just records.

Complex multi-step tasks that are still in progress appear as **active projects** where users can monitor and adjust remaining steps.

---

## Cross-Tier Flow Examples

### Example 1: Simple Task (No Project)
```
User runs "Summarize this PDF" task
  → Output saved to Creations
  → History entry in Projects (no active lifecycle)
```

### Example 2: Tribute (Full Lifecycle)
```
User opens "Create a Tribute" task
  → Task chain: Configure → Generate Invites → Attach Campaign
  → Draft saved to Creations (user can edit/refine)
  → User clicks "Launch"
  → Becomes active Project with participant tracking
  → Email campaign runs automatically
  → User monitors in Projects dashboard
```

### Example 3: Website Audit (External Tool)
```
User opens "Audit My Website" task (SiteElev8)
  → External tool runs, returns results via postMessage
  → Report saved to Creations
  → User chains "Generate Improvement Plan" task
  → Plan saved to Creations
  → Optional: Launch as Project to track implementation
```

---

## Persona Considerations

### Personal Users
- **Navigation**: "My Creations" / "My Projects"
- **Focus**: Life tasks — tributes, family events, personal planning
- **Tone**: Warm, supportive, outcome-focused

### Professional Users
- **Navigation**: "Creations" / "Projects"  
- **Focus**: Business tasks — campaigns, audits, client deliverables
- **Tone**: Efficient, metrics-driven, professional
- **Additional**: More task types, CRM integration, team features

### Shared Architecture
Both personas use the **identical four-tier hierarchy**. The difference is in available tasks, messaging tone, and which features are surfaced — not in the underlying structure.

---

## Design Principles

1. **Tasks are the universal entry point** — everything starts as a task, regardless of complexity
2. **Creations are private** — the workshop is yours alone until you choose to launch
3. **Projects are social** — they exist because other people are involved
4. **Chaining enables complexity** — simple tasks compose into sophisticated workflows
5. **History is always visible** — even one-off tasks leave a trail in Projects
6. **The interface is consistent** — a user should never need to know whether they're using a native task, external tool, or standalone app entry point
