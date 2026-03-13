# Glass AI — Pricing Strategy v1

> Last updated: 2026-03-13

---

## Philosophy

Hybrid billing: simple base tiers + high-value à la carte add-ons. Maximize ARPU (~$62 target) while minimizing decision fatigue. "Unlimited contacts" is a key differentiator against competitors who gate-keep stored data.

---

## Base Subscription Tiers

| | **Free** | **Starter** | **Pro** | **Power** |
|---|---|---|---|---|
| **Price** | $0 | $29/mo | $59/mo | $99/mo |
| **Annual** | — | $290/yr (17% off) | $590/yr (17% off) | $990/yr (17% off) |
| **AI Tasks** | 1,000/mo (pooled) | Unlimited | Unlimited | Unlimited |
| **AI Models** | Gemini Flash Lite only | Flash + Flash Lite | All models (incl. Pro/GPT-5) | All models (incl. Pro/GPT-5) |
| **Concurrent Agents** | — | 1 | 3 | Unlimited |
| **Behavioral Memory** | 7 days | 30 days | 90 days | Custom retention |
| **Internal Emails** | — | 200/mo | Unlimited | Unlimited |
| **Ad-hoc Sends** | — | 50/mo | 500/mo | Unlimited |
| **Contacts** | 250 | 250 | 250 (unlimited w/ Email add-on) | 250 (unlimited w/ Email add-on) |
| **Microsites** | — | 1 | Unlimited | Unlimited |
| **Marketplace Access** | Browse | Basic | Full | Full + publish |
| **Team Seats** | 1 | 1 | 1 | Up to 5 |
| **Support** | Community | Email | Priority | Dedicated |

### Tier Positioning

- **Free**: Try-before-you-buy. 7-day memory, daily task cap. No outreach.
- **Starter**: Solo users who want reliable daily AI assistance.
- **Pro**: Full Glass AI experience — unlimited tasks, advanced connectors, weekly reports.
- **Power**: Teams and high-volume users — shared connectors, audit exports, custom retention.

---

## À La Carte Add-Ons

### Email Infrastructure — Cold Outreach ($79/mo)

The outreach engine. Requires Pro or Power tier.

| Feature | Included |
|---|---|
| **Contacts** | **Unlimited** (store as many as you want) |
| **Active Campaigns** | 5 concurrent |
| **Warmed Mailboxes** | 3 |
| **Domains** | 1 (auto-provisioned via Porkbun) |
| **Sends/Day** | ~150/day (across 3 mailboxes) |
| **Monthly Send Cap** | ~4,500/mo |
| **Email Validation** | Included (Reoon — required before campaign activation) |
| **Setup Fee** | $29 one-time |

**Expansion Packs:**

| Pack | Price | What You Get |
|---|---|---|
| +3 Mailboxes + 1 Domain | $49/mo | Doubles capacity to ~300/day, ~9,000/mo |
| +10 Campaigns | $29/mo | 15 concurrent campaigns total |
| Extra Domain Only | $15/mo | Additional isolated sending domain |

**Validation Gate:** All contacts must pass Reoon email validation before entering active campaigns. Invalid/risky emails are flagged and excluded from sends. This protects domain reputation without needing artificial contact caps.

**Why "Unlimited Contacts" Wins:**
1. No artificial gatekeeping — competitors charge per-lead, which feels punitive
2. Storage is cheap — contacts in Postgres cost near-zero
3. Natural throttle exists — mailbox warmup and daily send limits prevent abuse
4. Upsell is on throughput, not data — users upgrade for more mailboxes/sends

### Other Add-Ons

| Add-On | Price | Description |
|---|---|---|
| **Extra Agent Slot** | $10/mo per agent | Beyond tier limit |
| **White-Label Domain** | $29/mo | Custom `agent.yourdomain.com` |
| **Extended Retention** | $19/mo | 365-day behavioral memory |
| **API Access** | $49/mo | Programmatic agent control, webhooks |
| **Creator Pro** | $19/mo | Marketplace commission reduced from 25% → 10% |

---

## Competitive Positioning

| Platform | Contacts | Sends/mo | Price |
|---|---|---|---|
| **Instantly** | 1,000 | 5,000 | $30/mo |
| **Smartlead** | 2,000 | 6,000 | $39/mo |
| **Apollo** | Limited | Limited | $49/mo |
| **Glass AI** | **Unlimited** | ~4,500 | $79/mo add-on |

Glass AI differentiator: Outreach is one capability inside a full AI agent platform, not a standalone tool. Users get CRM, memory, coaching, and outreach in one system.

---

## Revenue Model & Unit Economics

### AI Model Routing by Tier

| Tier | Available Models | Cost/Task (est.) |
|---|---|---|
| **Free** | Gemini Flash Lite only | ~$0.01 |
| **Starter** | Flash + Flash Lite | ~$0.01-0.03 |
| **Pro** | All (Flash Lite, Flash, Pro, GPT-5) | ~$0.01-0.15 |
| **Power** | All (Flash Lite, Flash, Pro, GPT-5) | ~$0.01-0.15 |

Routing is enforced at the edge function level. Free/Starter requests to premium models return a 403 with upgrade prompt.

### Progressive Degradation (Free Tier UX)

| Tasks Used | Behavior |
|---|---|
| 0–699 | Normal experience |
| 700 | "Running low" banner appears: "You've used 700 of 1,000 tasks this month" |
| 900 | Persistent warning + "Upgrade to Unlimited" CTA |
| 950 | Countdown: "50 tasks remaining" in header |
| 1,000 | Soft block: "You've reached your monthly limit. Upgrade or wait until [reset date]" |

Reset is calendar-monthly (1st of each month).

### COGS per Email Infrastructure user:
- Porkbun domain: ~$10/yr ($0.83/mo)
- InfraMail 3 mailboxes: ~$15/mo
- Instantly warmup: ~$10/mo
- Reoon validation: ~$2/mo (usage-based)
- **Total COGS: ~$28/mo**
- **Gross margin on $79 add-on: ~65%**

### Free User Unit Economics

| Metric | Value |
|---|---|
| Avg tasks/mo (free user) | 100-300 |
| Cost/task (Flash Lite) | ~$0.01 |
| **Avg cost/free user** | **$1-3/mo** |
| Break-even conversion rate | ~7-8% |
| Target conversion rate | 10%+ |

At 10% conversion with $63 ARPU:
- 90 free users × $2/mo = $180/mo cost
- 10 paid users × $63 = $630/mo revenue
- **Net: +$450/mo per 100-user cohort**

### Blended ARPU Target:
- 60% Starter/Pro base: ~$44 avg
- 20% with Email add-on: +$16 blended
- 10% with other add-ons: +$3 blended
- **Blended ARPU: ~$63/mo**

---

## Stripe Implementation

### Existing Products (base tiers):
- Starter: `prod_U7ujqmVaMjHzFG` / `price_1T9etnPJcRDpTtF9k8ISijzK`
- Pro: `prod_U7ujSQ9xAB3KLj` / `price_1T9euEPJcRDpTtF9XyNgYJc3`
- Power: `prod_U7ukvdx3ravwKa` / `price_1T9eumPJcRDpTtF9afUZZAQQ`

### To Create (add-ons):
- [ ] Email Infrastructure — $79/mo recurring
- [ ] Email Setup Fee — $29 one-time
- [ ] Mailbox Expansion Pack — $49/mo recurring
- [ ] Campaign Expansion Pack — $29/mo recurring
- [ ] Extra Domain — $15/mo recurring
- [ ] Extra Agent Slot — $10/mo recurring
- [ ] White-Label Domain — $29/mo recurring
- [ ] Extended Retention — $19/mo recurring
- [ ] API Access — $49/mo recurring
- [ ] Creator Pro — $19/mo recurring

### Gating Logic:
- Base tier features: enforced via `useSubscriptionGating.ts` hook
- Add-on features: check `subscriptions.plan` + add-on product IDs
- Email outreach: blocked unless Email Infrastructure add-on active
- Contact storage: 250 on all tiers; unlimited when Email Infrastructure add-on active
- Send limits: enforced at campaign-runner level via mailbox count × daily limit

---

## Sales Suite Bundle — $129/mo

**"Everything you need for outbound"**

Includes:
- Email Infrastructure ($79)
- API Access ($49)
- Creator Pro ($19)

**À la carte total: $147/mo → Bundle: $129/mo (save $18/mo / $216/yr)**

Requires Pro or Power base tier.

---

## Launch Promotion Strategy

### "Early Adopter" Program

**Annual plans:**
- **25% off first year** on any annual plan (base tiers + add-ons + Sales Suite)
- Applied via Stripe coupon code (single-use, auto-expires)
- Discount applies to Year 1 only; renews at full price

**Monthly plans:**
- **25% off monthly** for the first 12 months (then full price)
- Applied via Stripe coupon with `duration: "repeating"`, `duration_in_months: 12`

### Scarcity Constraints (pick one or both):
- **Time-limited**: Promo open for first 90 days post-launch
- **Quantity-limited**: First 1,000 subscribers (creates urgency + manageable cohort)

**Recommendation**: Use both — "First 1,000 users OR 90 days, whichever comes first." This creates dual urgency.

### Implementation:
- [ ] Create Stripe coupon: `EARLY_ADOPTER_ANNUAL` — 25% off, once, applies to first invoice
- [ ] Create Stripe coupon: `EARLY_ADOPTER_MONTHLY` — 25% off, repeating, 12 months
- [ ] Add redemption counter (track against 1,000 cap via `subscriptions` table count)
- [ ] Add promo banner to pricing page with live counter: "X of 1,000 spots remaining"
- [ ] Auto-disable coupon codes when cap reached or 90 days elapsed
- [ ] Tag early adopter users in profiles for future loyalty perks

### Effective Pricing During Promo:

| Plan | Regular | Early Adopter (Monthly) | Early Adopter (Annual) |
|---|---|---|---|
| Starter | $29/mo | $21.75/mo | $217/yr ($18/mo) |
| Pro | $59/mo | $44.25/mo | $442/yr ($37/mo) |
| Power | $99/mo | $74.25/mo | $742/yr ($62/mo) |
| Email Add-on | $79/mo | $59.25/mo | $592/yr ($49/mo) |
| Sales Suite | $129/mo | $96.75/mo | $966/yr ($81/mo) |

---

## Decisions Log

| Decision | Resolution |
|---|---|
| Free tier contacts | 250 contacts (same for Personal & Professional personas) |
| Annual add-on discount | Yes, same 17% as base tiers |
| Enterprise tier | Skip for V1 — Power tier covers teams of 5 |
| Sales Suite bundle | Yes — $129/mo (Email + API + Creator Pro, save $18) |
| Launch promo | 25% off Year 1 (annual) or first 12 months (monthly) |
| Promo cap | First 1,000 users OR 90 days, whichever first |
| Contact validation | Required (Reoon) before campaign activation |
| Contact limits | Unlimited with Email add-on; 250 without |
| Free tier tasks | 1,000/mo pooled (not daily) — binge-then-upsell model |
| Free tier models | Gemini Flash Lite only (~$0.01/task, $1-3/mo avg cost) |
| Paid tier models | Starter: Flash + Lite; Pro/Power: All models incl. Pro & GPT-5 |
| Progressive degradation | Banners at 700, 900, 950 tasks; soft block at 1,000 |
| Early Adopter perk | Unlimited tasks for 6 months on Starter tier |
