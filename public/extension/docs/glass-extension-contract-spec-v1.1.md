# Glass AI ↔ Extension Contract Spec (Ground Truth)

**Version:** 1.1 · **Extension:** v9.31 · **Date:** 2026-04-16

## v9.31 extension implementation (this folder)

| Item | Status |
|------|--------|
| `source_app: "glassai-extension"` on every Scribe observation | `content.js` `sendScribeObservation`; `background.js` buffer push + `flushScribeBuffer` normalization before `ingest-scribe` |
| `satellite-sync` batch | `source_app: "glassai-extension"`; `source_artifact_id` derived for dedup; high-value = (summary/conversation/intent + description >100 chars) OR (confidence ≥ 0.8 + description >50 chars) |
| Structured context | `EXTRACT_CONTEXT` / alias `EXTRACT_STRUCTURED_CONTEXT` → `extractStructuredContext()` |
| Context on demand | Internal + external: `GET_PAGE_CONTEXT` and alias `GET_STRUCTURED_CONTEXT` → `{ context, dom }` (`dom` from `EXTRACT_DOM`, best-effort) |
| Manifest | `version`: **9.31** |

## Backend expectations (Lovable / Supabase)

- **`POST .../ingest-scribe`** — body `observations[]` each includes **`source_app`: `"glassai-extension"`** (v9.31).  
- **`POST .../satellite-sync`** — `action: "batch"` items use **`source_app`: `"glassai-extension"`** (not `glass-extension`).  
- **`shared_memory` / dedup`** — follow your edge rules for `source_product` + `payload_hash` (scribe) and `(user_id, source_app, source_artifact_id)` (satellite).

## Message types (additive)

- `EXTRACT_STRUCTURED_CONTEXT` → same as `EXTRACT_CONTEXT`  
- `GET_STRUCTURED_CONTEXT` → same as `GET_PAGE_CONTEXT`  
- `CHECK_VERSION` / `GET_VERSION` — unchanged (already in `background.js`)

## Handoff for dashboard / web app

1. **`chrome.runtime.sendMessageExternal` `GET_PAGE_CONTEXT`** response shape is now **`{ context, dom }`** where `context` is structured (see `content.js` `extractStructuredContext`) and `dom` is `{ url, title, elements }` or `null` if extraction failed.  
2. Filter satellite / shared_memory queries with **`source_app = 'glassai-extension'`** where applicable.  
3. If ingest-scribe validates `source_app`, allow **`glassai-extension`** on observation objects.

## Do not change (per product policy)

`API_BASE`, embedded anon `API_KEY`, auth storage keys, `externally_connectable` matches, Scribe 60s / 50 threshold, Shadow DOM `closed` mode — unless product explicitly revises.
