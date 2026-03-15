# Glass AI — Launch Readiness Audit
**Date:** 2026-03-15  
**Auditor:** Lovable AI  
**Scope:** Full codebase, database, edge functions, RLS policies

---

## P0 — BLOCKS LAUNCH (Must fix before any user touches this)

### 1. STRIPE_SECRET_KEY Missing
- **Impact:** `check-subscription`, `create-checkout`, `customer-portal` all throw immediately
- **Symptom:** AuthContext calls `check-subscription` every 60s → silent console errors for every user
- **Fix:** Add STRIPE_SECRET_KEY via secrets tool. 5 minutes.

### 2. SharedPage View Count Update Fails Silently
- **File:** `src/pages/SharedPageView.tsx:23-27`
- **Issue:** Anon/public viewers hit `shared_pages.update()` to increment `view_count`, but RLS only allows `owner_id = auth.uid()` for writes. Update silently fails for every non-owner visitor.
- **Fix:** Add an RPC function `increment_page_view(slug)` with SECURITY DEFINER, or add anon UPDATE policy scoped to `view_count` column only.

### 3. ConnectorWizards Are Fake
- **File:** `src/components/settings/ConnectorWizards.tsx`
- **Issue:** Gmail, Twilio, WhatsApp, Telegram connector flows show success UI but don't actually connect anything. No OAuth, no API key storage, no backend integration.
- **Impact:** Users click "Connect Gmail" → see green checkmark → nothing works.
- **Fix:** Either remove the connectors from UI until real, or add "Coming Soon" badges and disable the connect buttons.

### 4. Email Campaign System Has No Send Infrastructure
- **Issue:** CampaignsPage fetches real DB data and UI is functional, but `campaign-runner` edge function requires `send-email-proxy` which needs configured email infrastructure (SMTP or VTB bridge).
- **Impact:** Users can create campaigns but emails never send.
- **Fix:** Wire up email domain + transactional email infrastructure.

---

## P1 — DEGRADES LAUNCH (Causes bad first impressions)

### 5. Non-Semantic Color Classes (25 files)
- **Files:** DealsPage, CampaignsPage, BatchAuditRunner, ConnectorWizards, PublicBookingPage, PersonaSelector, etc.
- **Issue:** ~219 instances of `bg-green-500`, `text-yellow-600`, `bg-red-500`, etc. instead of semantic tokens
- **Impact:** Breaks dark/light theme consistency
- **Fix:** Replace with semantic tokens. Batch find-replace.

### 6. File Upload in Chat Does Nothing Useful
- **File:** `src/pages/ChatPage.tsx:370-397`
- **Issue:** Image attachments just append `[Attached image: filename]` as text — file content never sent to AI.
- **Fix:** Either upload to storage and pass URL, or remove the paperclip button.

### 7. TODO: Shared Count in Achievements
- **File:** `src/pages/AchievementsPage.tsx:117`
- **Code:** `sharedCount: 0, // TODO: wire up when sharing table exists`
- **Fix:** Query `user_creations` or `shared_pages` count.

### 8. Quick Chips in Chat Are Generic/Stale
- **File:** `src/pages/ChatPage.tsx:135-141`
- **Issue:** "SkyMiles" Delta Airlines chip feels like test data. Should match Glass AI's value prop.
- **Fix:** Replace with Glass AI-relevant quick tasks.

### 9. No Remix Button on SharedPageView
- **File:** `src/pages/SharedPageView.tsx:73-92`
- **Issue:** Shows "Create Yours Free" but no actual **Remix** flow to clone and customize. This is the core viral loop.
- **Fix:** Add "Remix This" button that pre-fills CoCreationFlow with original answers.

### 10. Dashboard Uses BrowsableRoute
- **File:** `src/App.tsx:86`
- **Issue:** Unauthenticated users can see dashboard (with empty data). Confusing UX if not intentional.

### 11. Video Pipeline Uses Placeholder Images
- **File:** `src/components/home/CoCreationFlow.tsx:416-424`
- **Code:** `image_url: null` — video renders as text cards, not AI images.

### 12. Empty KNOWN_EXTENSION_IDS
- **File:** `src/pages/AuthPage.tsx:16-18`
- **Issue:** Extension auth token push never fires via `chrome.runtime.sendMessage`.

---

## P2 — POST-LAUNCH (Polish, tech debt, performance)

### 13. Unvirtualized Lists
- ContactsPage, AgentRunHistory, CampaignsPage render all items. Sluggish at 100+.

### 14. OpenClaw Hardcoded Colors
- `AppShell.tsx:281,321` uses `bg-black/60`, `border-red-500/20`.

### 15. Subscription Table vs Stripe Drift
- `generate-micro-site` checks local table, `check-subscription` checks Stripe directly.
- Fix: Stripe webhook → sync.

### 16. Agent Execution Scope Unclear
- Dashboard agent is plan-only. Web automation requires extension.
- Fix: Clear UX messaging.

---

## Security Summary

| Area | Status | Notes |
|------|--------|-------|
| RLS on all tables | ✅ | Every table has user_id scoped policies |
| Auth gating | ✅ | ProtectedRoute on sensitive pages |
| Client-side role checks | ✅ | None found |
| Edge function auth | ✅ | All check Authorization header |
| Exposed keys | ✅ | Only anon key in client |
| SharedPages view_count | ⚠️ | Anon can't update (silent fail) |
| ConnectorWizards | ⚠️ | Fake OAuth flows |

## Data Integration Summary

| Component | Source | Status |
|-----------|--------|--------|
| Dashboard | Real DB | ✅ |
| Contacts/Deals | Real DB | ✅ |
| Campaigns | Real DB | ✅ (can't send) |
| Chat/Agent | Real API | ✅ |
| Billing | Stripe API | ❌ No key |
| Co-Creation | Real API | ✅ |
| Shared Pages | Real DB | ✅ |
| Task Templates | Hardcoded TSX | ⚠️ Static |
| Achievements | Partial (1 TODO) | ⚠️ |

---

## Recommended Fix Order

1. **Add STRIPE_SECRET_KEY** (5 min)
2. **Fix SharedPage view_count RLS** (10 min)
3. **Disable ConnectorWizards** (15 min)
4. **Add email infrastructure** (30 min)
5. **Replace chat quick chips** (5 min)
6. **Wire achievements sharedCount** (5 min)
7. **Add Remix button to SharedPageView** (30 min)
8. **Batch replace non-semantic colors** (1-2 hrs)
9. **Clarify agent execution scope** (15 min)

**Total: ~4-5 hours for all P0 + P1 fixes.**
