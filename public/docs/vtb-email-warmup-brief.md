# VTB Integration Brief for Glass AI

**Source Project:** Virtual Team Builder (tbvedtvlrnsqjriqgtsd)  
**VTB URL:** https://tbvedtvlrnsqjriqgtsd.supabase.co  
**Last Updated:** 2026-03-15  

---

## 4 Provisioning API Endpoints (Live)

All require `Authorization: Bearer <VTB_API_KEY>` header.

| Endpoint | Purpose |
|----------|---------|
| `provision-email-domain` | Purchase + configure DNS for outreach domains (Porkbun) |
| `provision-mailbox` | Create mailbox on domain (InfraMail) |
| `start-warmup` | Enroll mailbox in warming pool (Instantly) |
| `warmup-status` | Check warmup health score + readiness |

## Authentication

Set `VTB_API_KEY` in Glass AI secrets to match VTB's `CROSS_PROJECT_API_KEY`.  
Both that key and the service role key are accepted.

**Glass AI Secrets (configured):**
- `VTB_API_KEY` ✅
- `VTB_SUPABASE_URL` ✅

## Email Fleet Model

- **High-account/low-send:** 10-15 emails/day/mailbox
- **20-30 mailboxes/domain**
- **14-21 day warmup** before graduation (score 50+)

## Endpoint Schemas

### 1. `provision-email-domain`
- **Input:** `{ domain: string, dns_records: object }`
- **Action:** Purchase domain via Porkbun API, configure DNS (MX, SPF, DKIM, DMARC)
- **Returns:** `{ domain_id, domain, status, dns_records }`

### 2. `provision-mailbox`
- **Input:** `{ domain_id: string, first_name: string, last_name: string, email_address: string }`
- **Action:** Create mailbox via InfraMail API
- **Returns:** `{ mailbox_id, email_address, status }`

### 3. `start-warmup`
- **Input:** `{ email_address: string, daily_limit: number }`
- **Action:** Enroll email in Instantly warmup campaign
- **Returns:** `{ warmup_id, status, estimated_ready_date }`

### 4. `warmup-status`
- **Input:** `{ email_address: string }`
- **Action:** Query Instantly for warmup progress
- **Returns:** `{ warming_score: number, health: string, daily_sends: number, reputation: string }`

## Skill Engine

Already ported to Glass AI's `agent-run` — 30+ skills, smart model routing, persona system, parallel group support.

## Shared Memory

VTB subscribes to `shared_memory` (source: `glassai`) for `extracted_entity` and `intent_signal` events.  
Observer deduplication: VTB defers if `copilotEnabled: true` in localStorage.

## Partner Skill Proxy

Marketplace skills (e.g., SiteElev8 audits) route through `partner-skill-proxy` on the shared Supabase backend (`ymfmheg…`) with tier-gating (free teaser vs. paid full reports).

## Tier Structure

- **$79/mo flat rate:** 3 warmed mailboxes (~4,500 sends/mo), 1 domain, unlimited contacts
- **Expansion packs:** +$49/mailbox, +$29/campaign, +$15/domain
- **Domain strategy:** Separate TLDs to isolate sending reputation from primary brand

## Contact Validation

All contacts must pass mandatory Reoon validation before being eligible for campaigns.  
Handled on Glass AI side via `validate-emails` edge function.
