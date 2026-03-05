# Contextual Memory Architecture — ADR Addendum
## Glass AI — The Glass Layer

**Status:** Approved Design — P0+P1+P2 Implemented, Proactive Preprocessing Implemented, Light Watchdog Implemented, P3 Planned  
**Date:** 2026-03-05  
**Relates to:** ADR §6 (Second Brain), §4.4 (Privacy by Design)
**Terminology:** The "Glass Layer" is the official name for Glass AI's core technology — the transparent, non-interruptive intelligence surface projected onto any application (browser or desktop) without touching the underlying interface. All documentation and code should use this term consistently.

---

## 1. Problem Statement

Glass AI guides users through multi-page workflows on arbitrary websites. When a user navigates from Page A to Page B:
- All DOM context from Page A is lost
- Transient data (confirmation codes, reference numbers, OTPs) shown on Page A may be needed on Page B
- The user's active goal and step progress resets if the content script reinitializes
- Valuable structured data (contact info, form values) observed during browsing could save users time on future pages (e.g., auto-suggesting CRM field values)

**Core insight:** Glass AI already *sees* the data the user needs — it just doesn't *remember* it.

---

## 2. Architecture: Four-Tier Memory Model

### Tier 0 — Task-Scoped Capture (P0, Implemented)
| Attribute | Value |
|-----------|-------|
| **What's captured** | OTPs, confirmation codes, reference/tracking numbers, API keys, temporary passwords detected via regex patterns on the current page |
| **Storage** | `chrome.storage.session` (cleared when browser closes) |
| **TTL** | OTP: 5 min, codes/refs: 1 hour, passwords: never stored unless user opts in |
| **Privacy gate** | PII auto-masking runs BEFORE storage. SSNs, credit cards, health data are NEVER stored. |
| **Suggestion UX** | When user lands on a page with empty inputs that match a captured value's type, Glass Panel shows: "I captured [N] values from your recent browsing that may fit fields on this page. Want me to fill them?" |
| **Fill behavior** | Batch fill on consent → user reviews → user clicks Save. Human-in-the-loop preserved. |

### Tier 1 — Session Continuity (P1, Planned)
| Attribute | Value |
|-----------|-------|
| **What's captured** | Active goal, step progress, DOM snapshot hash, chat history, page-specific element cache |
| **Storage** | `chrome.storage.session` + in-memory |
| **TTL** | Until session ends or goal changes |
| **Purpose** | Survive page navigations during active guidance without re-querying the AI. Cache pre-computed step plans keyed by DOM hash. |

### Tier 2 — Behavioral Memory (P2, Implemented)
| Attribute | Value |
|-----------|-------|
| **What's captured** | Page visit patterns, form field values, contact info (names, emails, phones, companies, addresses), recurring workflows |
| **Storage** | `IndexedDB` (local-first, 30-day rolling buffer) |
| **TTL** | 30 days default, auto-purged on load |
| **Privacy gate** | PII auto-masking applied before storage. SSNs/credit cards blocked. HIPAA mode blocks medical data. |
| **Purpose** | Power Universal Form Intelligence. Cross-domain suggestions: e.g., contact info from LinkedIn → Salesforce form, W-2 values from employer portal → TurboTax fields. |

### Tier 3 — Second Brain Cloud Sync (P3, Planned)
| Attribute | Value |
|-----------|-------|
| **What's captured** | Semantic embeddings of Tier 2 data, daily synthesis, cross-device state |
| **Storage** | Encrypted cloud (Lovable Cloud / user's own backend) |
| **TTL** | User-configured retention period |
| **Privacy gate** | "Encrypted Cloud" tier required. HIPAA mode disables entirely. |
| **Purpose** | Natural language search across browsing history, daily AI reports, cross-device continuity. |

---

## 3. Privacy & Security Architecture

### PII Auto-Masking (Pre-Storage Filter)
Every value passes through the PII filter BEFORE entering any storage tier:

| Pattern | Action | Rationale |
|---------|--------|-----------|
| SSN (`XXX-XX-XXXX`) | **BLOCK** — never stored | Legal liability |
| Credit card (16-digit Luhn-valid) | **BLOCK** — never stored | PCI compliance |
| Health/medical terms (ICD codes, diagnosis keywords) | **BLOCK in HIPAA mode** | HIPAA compliance |
| Email addresses | Store only in Tier 2+ with explicit consent | Useful for CRM, but sensitive |
| Phone numbers | Store only in Tier 2+ | CRM-relevant |
| Passwords | **NEVER stored** unless user explicitly opts in per-instance | Trust |

### Privacy Tier Enforcement
| Setting | Tier 0 | Tier 1 | Tier 2 | Tier 3 |
|---------|--------|--------|--------|--------|
| **Local Only** | ✅ device only | ✅ device only | ✅ IndexedDB | ❌ disabled |
| **Encrypted Cloud** | ✅ device only | ✅ device only | ✅ + cloud sync | ✅ full |
| **HIPAA Mode** | ✅ (medical blocked) | ✅ | ❌ disabled | ❌ disabled |

---

## 4. Suggestion UX Design

### Decision: Glass Layer Notification + Glow Confirmation (Hybrid)

**Rejected alternatives:**
- Inline tooltip per field — doesn't support batch action, clutters page with many matches
- Glow-only — no single "fill all" action, overwhelming with 15+ fields

**Chosen approach:**

1. **Detection:** On page load or navigation, scan for empty `<input>`, `<textarea>`, `<select>` fields. Cross-reference field labels/names/placeholders against captured values.

2. **Notification:** The Glass Layer shows a non-intrusive card:
   > "I recognize **7 fields** I can help fill from your recent browsing. Want me to populate them?"
   > `[Yes, fill them]` `[Show me first]` `[Dismiss]`

3. **"Show me first"** → fields get a subtle glow border (accent color pulse) so user can see WHICH fields will be filled before committing.

4. **"Yes, fill them"** → all matching fields populate simultaneously with a brief glow animation. User reviews and clicks Save themselves.

5. **Principle:** Human-in-the-loop companion. The user always has the final decision. Glass AI never submits forms — only fills fields on explicit consent. As the Autonomy Dial advances, low-risk actions (filling known fields) may auto-execute while high-risk actions (submit, purchase, delete) always require consent.

---

## 5. Value Detection Patterns (Tier 0)

### What We Scan For
| Type | Detection Pattern | TTL | Example |
|------|------------------|-----|---------|
| OTP / Verification code | 4-8 digit number near keywords: "code", "OTP", "verify", "confirmation" | 5 minutes | "Your code is **482916**" |
| Reference / Tracking number | Alphanumeric 6-20 chars near "reference", "tracking", "order", "ticket", "case" | 1 hour | "Ref: ABC-123456" |
| API key / Token | Long alphanumeric string (20+ chars) near "key", "token", "secret" | 1 hour | "Your API key: sk_live_..." |
| Temporary password | Near "temporary", "one-time", "reset" + password patterns | 10 minutes | "Temp password: Xk9#mP2!" |
| Configuration value | Key-value pairs in settings/config pages, labeled values | 1 hour | "Port: 5432", "Region: us-east-1" |

### What We NEVER Capture
- SSN patterns (XXX-XX-XXXX)
- Credit card numbers (13-19 digits passing Luhn check)
- Health data keywords when HIPAA mode is on
- Passwords from login forms (detectable by `type="password"` + no "temporary"/"reset" context)

---

## 6. Universal Form Intelligence

**Core Insight:** Glass AI is NOT just a CRM enhancer — it is a **universal enhancement to every form on the web**. Any page with input fields is a candidate for intelligent pre-population from previously observed data.

The concept applies equally to:
- **CRMs** (Salesforce, HubSpot, Pipedrive) — fill contact/deal fields from LinkedIn, email, or company websites visited earlier
- **Tax software** (TurboTax, H&R Block) — carry over W-2 values, employer EINs, bank routing numbers seen on other pages
- **Healthcare portals** — patient intake forms pre-filled from insurance cards or prior visit summaries (privacy-gated)
- **E-commerce checkouts** — shipping/billing from prior orders on other sites
- **Government forms** — DMV, visa applications, benefits enrollment from supporting documents viewed online
- **Developer tools** — config values, API keys, environment variables from docs pages
- **HR/onboarding systems** — employee info from offer letters, tax forms, direct deposit setup
- **Insurance applications** — VIN numbers, property details, coverage amounts from comparison sites
- **Academic submissions** — student IDs, course codes, advisor info from university portals
- **Any SaaS settings page** — configuration values observed in documentation or other tools

**The key principle:** Glass AI already *sees* this data during normal browsing. The only question is whether it *remembers* and *suggests* it when the user encounters a matching field later. This is not CRM-specific intelligence — it is **Universal Form Intelligence**.

### Implementation Path:
1. **P0 (now):** Capture codes/OTPs/config values for same-task continuation
2. **P1:** Session continuity — persist goals, steps, chat across navigations
3. **P2:** Persistent behavioral memory → Universal Form Intelligence (IndexedDB, 30-day rolling)
4. **P3:** Cloud sync + semantic search → Second Brain + cross-device form intelligence

### Competitive Moat:
No existing product combines:
- Universal (works on ANY site with ANY form, zero pre-configuration)
- AI-driven field matching (semantic label matching, not hardcoded field maps)
- Privacy-first (local-first, user consent required, PII auto-masked)
- Human-in-the-loop UX (suggest and batch-fill on consent, auto-execute low-risk with Autonomy Dial)
- Cross-domain memory (data from Site A suggests fills on Site B)
- Autonomy Dial readiness (architecture supports progression from companion → co-pilot → autopilot)

---

## 7. Autonomy Dial Framework

Glass AI is architected for a progressive autonomy spectrum — the "Autonomy Dial." The strategic insight: while competitors race to build fully autonomous agents that struggle with trust and accuracy, Glass AI starts as the transparent companion that earns trust by showing its work. Every interaction trains intent understanding, builds the cross-domain data graph, and validates execution accuracy. When the user is ready — or when the market demands it — we turn the dial.

### Phase 1: Companion (Current)
- Observe, suggest, fill forms with consent, guide visually
- Human clicks every button, makes every decision
- Glass AI provides the intelligence, human provides the agency
- **Value:** Universal coverage today — works on any site, any task

### Phase 2: Co-pilot (Near-term)
- Auto-execute low-risk actions (fill known fields, click "Next" buttons)
- Confirm medium-risk actions ("I'm about to navigate to Settings — OK?")
- Always-confirm high-risk actions (submit, purchase, delete, send)
- User-configurable trust thresholds per domain and action type
- **Value:** 3-5x speed improvement on repetitive workflows

### Phase 3: Autopilot (Future)
- Full task execution with human override at any point
- Complete audit trail with step-by-step replay
- One-click rollback for reversible actions
- Anomaly detection pauses execution when patterns change
- **Value:** 10x+ productivity, "set it and forget it" for routine tasks

### Consent Tier System (Planned)

| Tier | Risk Level | Examples | Behavior |
|------|-----------|----------|----------|
| **Auto** | Low | Fill known form fields, scroll, highlight | Execute silently, log action |
| **Notify** | Medium | Click navigation buttons, open dropdowns, select options | Execute + show brief toast notification |
| **Confirm** | High | Submit forms, send emails, make purchases, delete data | Pause + require explicit user approval |
| **Block** | Critical | Financial transactions over threshold, irreversible deletes | Require 2-step confirmation + cooldown |

Users can customize tier assignments per domain, per action type, and globally. The system defaults to the most conservative tier and learns from user behavior.

### Strategic Rationale

> "Glass AI is building the trust infrastructure for web automation. We start where no one else is — as a transparent companion that earns trust by showing its work. Every interaction trains our understanding of user intent, builds our cross-domain data graph, and validates our execution accuracy. When the user is ready — or when the market demands it — we turn the dial from companion to co-pilot to autopilot. We're not building an agent that asks for permission. We're building the only agent that already earned it."

**Defensibility:** By the time autonomous agents solve trust for 10 tasks, Glass AI's companion model has covered 10,000 across every domain — with the behavioral data to automate them accurately when the dial turns.

---

## 8. Open Questions

1. **Consent granularity:** Per-value opt-in vs. per-type opt-in vs. global toggle? (Current: global toggle per privacy tier)
2. **Cross-device sync format:** JSON blobs vs. vector embeddings? (Deferred to P3)
3. **Rate of false positives:** How often will the regex patterns match non-code text? (Needs real-world testing)
4. **Form field matching accuracy:** AI-based semantic label matching vs. pre-built field maps for top verticals (CRM, tax, healthcare, e-commerce)? (Deferred to P2)
5. **Notification fatigue:** How often should we surface "I can fill fields" before it becomes annoying? (Suggest: max 1 per page load, dismissable with "don't ask on this site")
6. **Domain-specific capture patterns:** Should we add vertical-specific patterns (e.g., VIN numbers for insurance, EIN for tax) beyond the generic P0 patterns? (P2)
7. **Field confidence thresholds:** When matching captured data to form fields across different domains, what confidence score justifies a suggestion vs. requiring explicit user selection? (P2)
8. **Autonomy Dial defaults:** What should the default consent tier be for new users? (Recommendation: all actions start at "Confirm" tier, user opts into lower tiers per domain)
9. **Rollback architecture:** For Phase 3 autopilot, how do we implement undo for irreversible actions like sent emails or submitted forms? (Requires integration with host app APIs where available)

---

*This addendum extends the main ADR's §6 (Second Brain) with concrete implementation architecture for the contextual memory system.*
