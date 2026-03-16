# Glass AI — Strategic Ideas Backlog

> Persistent list of product ideas to revisit. Updated each session as needed.

---

## 1. Creator Report as a Sellable Product (2026-03-16)
**Status:** MVP In Progress ✅  
**Opportunity:** Users can generate one-click influencer/creator audit reports and sell them to influencers or businesses.  
**Key insight:** We already have the report generation engine, the CRM for distribution, and the billing/collection mechanism (Stripe). This creates an end-to-end revenue loop.

### Architecture — The Glass AI Revenue Flywheel
```
User A (Seller) → Creates masked report → Distributes via CRM
    → Person B sees teaser → Pays User A's price
    → Glass AI takes 25% commission
    → Person B gets full report + Glass AI account
    → Person B's dashboard shows the purchased report
    → Person B sees Glass AI's capabilities → becomes User A themselves
    → Repeat
```

### MVP (Building Now):
1. ✅ Report masking/gating layer (ReportGate component)
2. ✅ Seller storefront config (ProductConfig component)
3. ✅ Buyer checkout via Stripe (create-product-checkout edge function)
4. ✅ Commission tracking (product_purchases table with 25% platform fee)

### Still Needed for Complete System:
- **Stripe Connect payouts** — ✅ Seller onboarding flow built (seller-onboarding edge function + SellerOnboarding.tsx)
- **"Sell This Report" button** — ✅ One-click listing from any generated report (SellReportButton.tsx)
- **Tier gating** — ✅ Free users: 1 gated campaign/month. Turnkey ($99/mo): full access + payouts
- **Product Studio / folder management** — ✅ Built (ProductStudioPage.tsx, replaces "Creations")
- **Product Builder mode** — ✅ 6 templates (Website Audit, SEO, etc.) with URL scanning
- **Recurring monitoring engine** — scheduled re-scans with auto-delivery (cost: ~$0.03-0.08/scan)
- **Reverse referral commission** — ✅ Built (referral_commissions table, 10% for 12 months)
- **Seller analytics dashboard** — ✅ Sales tab in Product Studio
- **Payout system** — ✅ Stripe Connect Express accounts (seller-onboarding edge function)
- **Buyer dashboard integration** — ✅ fulfill-product-purchase auto-provisions buyer account
- **Quality gate** — AI professional score before sending (prevents spam/brand damage) — ❌ needs building
- **"Share & Earn" affiliate button** — promoters earn 10% on referred subs — ❌ needs building

### Sub-ideas:
- **Teach users to monetize reports** — Show how they can use Glass AI to generate reports and sell them to influencers (e.g., "Here's what we found about your channel — want the full audit?")
- **Automated report-as-a-service** — Let users set up automated report generation that runs on a schedule or trigger, creating a passive income stream
- **Revenue share model** — If users run transactions through Glass AI's billing infrastructure, take a percentage of revenue generated (marketplace fee, 25% platform fee)
- **Distribution advantage** — Most small business people or internet entrepreneurs handle distribution haphazardly. Glass AI's built-in CRM + outreach engine is the differentiator
- **Segment targeting** — Different report types for different segments: influencer audits, competitor analyses, market research reports
- **Zero-downside flywheel** — Even if sellers never close a sale, they're doing outreach with Glass AI branding (free marketing)

### Dependencies:
- Creator report engine (✅ built)
- CRM + outreach pipeline (✅ built)
- Stripe billing (✅ built)
- Shared viral pages (✅ built)
- Product listings table (✅ built)
- Product purchases table (✅ built)
- Report masking component (✅ built)
- Seller config UI (✅ built)
- Checkout edge function (✅ built)
- Revenue share accounting (❌ needs building)
- Self-service report customization UI (❌ needs building)
- Buyer auto-provisioning (❌ needs building)

---

## 2. Share Button on Reports (2026-03-16)
**Status:** Phase 2 — deferred  
**Note:** The "Made with Glass AI" banner already serves as the share/viral mechanism. A dedicated share button (copy link + social icons) makes more sense once authenticated users want to forward reports to colleagues. Natural upsell moment.

---

## 3. Feature Request Pipeline (existing)
**Note:** Capability gaps are already captured via regex in the chat edge function and surfaced in the Admin Command Center → Product Pipeline tab. This backlog file is for *strategic* ideas that are too high-level for the automated pipeline.
