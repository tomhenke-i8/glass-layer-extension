# Glass AI ↔ Extension Contract Spec (Ground Truth)

**Version:** 1.1 · **Extension:** v9.31 · **Date:** 2026-04-16

Paste this into Cursor as context before making extension changes.

## 1. Extension Architecture Summary

| File | Role | Lines |
|------|------|-------|
| manifest.json | MV3, permissions: activeTab/storage/scripting/contextMenus/alarms | 34 |
| background.js | Service worker: auth, Scribe buffer, API routing, watchdog | ~950 |
| content.js | Shadow DOM overlay: chat panel, guidance, social capture, Scribe observer | ~6720 |
| popup.js | Auth UI, Scribe toggle, chat, guidance tabs | ~475 |
| popup.html | Popup layout (460×600) | ~461 |

### Key State Variables (background.js)

- `scribeBuffer[]` — DOM observations queued for flush
- `autoScribeSessionId` — non-null when Scribe was auto-started for a guidance session
- `profilesCache` — cached browser_task_profiles (5 min TTL)
- `activeGuidanceTabs` — Set of tabIds with active walkthroughs

### Key State Variables (content.js)

- `executionActive` — step execution engine running
- `reactiveGoal` / `reactiveWatcher` — reactive continuation across navigations
- `activeSocialContext` — social draft capture state
- Session persistence via `chrome.storage.local` key `glassai_session`

## 2. Backend Endpoints (Edge Functions)

All at: `https://mmgooizxfzrexioyzqvl.supabase.co/functions/v1/`

### 2a. ingest-scribe — Scribe Flush Target

`POST /ingest-scribe`

**Auth:** Bearer `<user_jwt>`

**Body:**

```json
{
  "observations": [{
    "project_name": "string",
    "source_app": "glassai-extension",
    "event_type": "code_change | conversation | navigation | intent | summary",
    "payload": {
      "url": "string",
      "title": "string",
      "description": "string",
      "changes": ["string"],
      "cross_project_tags": ["string"],
      "confidence": 0
    },
    "timestamp": "string"
  }]
}
```

**Response:** `{ ingested: number, crossPosted: boolean }`

- Max 100 observations per call
- Dedup via SHA-256 hash of `user_id:glassai-scribe:event_type:url:description`
- Stored in `shared_memory` with `source_product = "glassai-scribe"`
- `source_app` persisted for satellite-sync filtering by origin

### 2b. satellite-sync — Canonical Brain Write-Through

`POST /satellite-sync` — actions: `upsert`, `search`, `batch` (max 50), `delete`.

`source_app` examples include `glassai-extension`.

### 2c. swarm-decompose

`POST /swarm-decompose` — actions: `decompose`, `status`, `synthesize`.

### 2d. plan-steps

`POST /plan-steps` — body includes `goal`, optional `domData`, `mode`, etc.

### 2e. bridge-memory

`POST /bridge-memory` — `get_task_profiles`, `increment_trigger`.

### 2f. Other Extension-Used Endpoints

log-session, daily-report, social-draft, populate-form.

## 3. Message Protocol (chrome.runtime)

### Internal (content ↔ background)

Includes: PLAN_STEPS / GET_COACHING_PLAN, CHAT_MESSAGE, SOCIAL_DRAFT, TOGGLE_SCRIBE, GET_SCRIBE_STATUS, SCRIBE_OBSERVATION, SCRIBE_MODE, LOG_SESSION, END_SESSION / STOP_GUIDANCE, GET_TASK_PROFILES, PROFILE_TRIGGERED, POPULATE_FORM, OPEN_CHAT_PANEL, START_GUIDANCE, RESUME_SESSION, EXTRACT_DOM, **EXTRACT_CONTEXT** (structured), **EXTRACT_STRUCTURED_CONTEXT** (alias), SHOW_HIGHLIGHTS, SHOW_TOAST, **GET_PAGE_CONTEXT**, **GET_STRUCTURED_CONTEXT** (alias), CHECK_VERSION, GET_VERSION (alias).

### External (web app → extension)

EXTENSION_AUTH_TOKENS, HIGHLIGHT_ELEMENT, CLEAR_HIGHLIGHTS, COPILOT_HANDSHAKE, GET_PAGE_CONTEXT, GET_VERSION.

**GET_PAGE_CONTEXT (v9.31):** returns structured `{ context, dom }` where `context` is the structured page summary and `dom` is `{ url, title, elements }` or `null` if extraction failed.

## 4. Database Tables Used

shared_memory, agent_runs, agent_actions, browser_task_profiles, behavioral_memory — as defined in the Lovable schema.

## 5. Auth Flow

Tokens in `chrome.storage.local`, `getAuthToken`, `authFetch`, proactive alarm, externally_connectable SSO.

## 6. DO NOT CHANGE (Constraints)

Do not change `API_BASE` or `API_KEY`; do not change auth storage keys; do not alter `externally_connectable` matches; do not remove existing message types (aliases additive); do not change Scribe flush interval (60s) or buffer threshold (50); do not add host_permissions beyond product policy; do not remove Shadow DOM isolation (`mode: "closed"`).

## 7. Extension Capabilities (Swarm Integration)

- EXTRACT_DOM → `{ url, title, elements[] }`
- EXTRACT_CONTEXT / EXTRACT_STRUCTURED_CONTEXT → structured page summary (compact)
- GET_PAGE_CONTEXT / GET_STRUCTURED_CONTEXT → request live context from active tab
- SCRIBE_OBSERVATION → buffer → ingest-scribe (**includes `source_app: glassai-extension`**)
- GET_TASK_PROFILES, PROFILE_TRIGGERED, POPULATE_FORM, SHOW_HIGHLIGHTS, SHOW_TOAST

## 8. v9.31 Changelog

- Add `source_app: "glassai-extension"` on all Scribe observations (content + flush normalization in background).
- `flushScribeBuffer` ensures every observation carries `source_app` before `ingest-scribe`.
- `satellite-sync` batch items use `source_app: "glassai-extension"`.
- High-value bridge: intent/summary/conversation with long description **or** `payload.confidence >= 0.8` with description length > 50.
- Message aliases: CHECK_VERSION / GET_VERSION; GET_STRUCTURED_CONTEXT / EXTRACT_STRUCTURED_CONTEXT.
- Manifest version **9.31**.
- `ingest-scribe` backend now accepts and persists `source_app` on each observation.

---

*This file is the single source of truth for both Lovable and Cursor.*
