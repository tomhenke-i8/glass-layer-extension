# Change Brief: VTB Email Warmup Integration

**Source Project:** Glass AI  
**Target Project:** Virtual Team Builder (VTB)  
**Change Type:** new_capability  
**Priority:** HIGH  
**Date:** 2026-03-15  
**Assessment Required:** Yes  

---

## Summary

Glass AI needs email warmup integration via VTB's email engine. Glass AI will proxy requests through a local edge function to VTB's Supabase endpoints for domain operations, mailbox provisioning, and warmup management.

## Architecture

- **Glass AI handles locally:** campaign-runner, send-email, receive-email, validate-emails (Reoon API)
- **VTB provides as shared services:** Domain ops (Porkbun), mailbox provisioning (InfraMail), warmup management (Instantly)
- **Communication:** Glass AI proxy edge function → VTB edge functions via service_role JWT auth

## Required VTB Endpoints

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

## Authentication

All endpoints should accept service_role JWT auth for cross-project calls:
```
Authorization: Bearer {VTB_SERVICE_ROLE_KEY}
```

## Secrets Required on Glass AI Side

| Secret | Purpose |
|--------|---------|
| `VTB_SUPABASE_URL` | VTB project URL for endpoint calls |
| `VTB_SERVICE_ROLE_KEY` | Service role key for authenticated cross-project calls |

## Tier Structure

- **$79/mo flat rate:** 3 warmed mailboxes (~4,500 sends/mo), 1 domain, unlimited contacts
- **Expansion packs:** +$49/mailbox, +$29/campaign, +$15/domain
- **Domain strategy:** Separate TLDs (e.g., glassaimail.com) to isolate sending reputation from primary brand

## Recommended Actions for VTB

1. Expose `provision-email-domain` edge function with Porkbun API integration
2. Expose `provision-mailbox` edge function with InfraMail API integration
3. Expose `start-warmup` edge function with Instantly API integration
4. Expose `warmup-status` edge function for health monitoring
5. All endpoints accept service_role JWT auth for cross-project calls
6. Add rate limiting per caller project to prevent abuse

## Contact Validation

All contacts must pass mandatory Reoon validation before being eligible for campaigns. This is handled on the Glass AI side via the existing `validate-emails` edge function.
