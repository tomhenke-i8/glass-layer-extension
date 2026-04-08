
# Glass Mind Chief of Staff Dashboard — Phase 1

## Scope
Build the foundation: config, file I/O commands, manual "Process Inbox", Recent Feed, and Backlog Kanban view. No auto-watcher yet (Phase 2).

## Architecture

### Rust Backend (src-tauri/)
- **New module `src-tauri/src/glass_mind.rs`** — All glass-mind file I/O commands:
  - `glass_mind_get_config` / `glass_mind_set_config` — Read/write `.glass-config.json` (stores root path, auto-process toggle)
  - `glass_mind_list_raw` — List files in `raw/` directory
  - `glass_mind_read_file` — Read any file under glass-mind root
  - `glass_mind_write_file` — Write file under glass-mind root (wiki/, outputs/, raw/)
  - `glass_mind_list_backlog` — List all `wiki/backlog/*.md` files, parse YAML frontmatter
  - `glass_mind_ensure_dirs` — Create raw/, wiki/, wiki/backlog/, outputs/ if missing
  - `glass_mind_open_folder` — Open glass-mind root in system file explorer
- **Register commands** in `main.rs`, add `mod glass_mind`
- **Tauri permissions** — Add `fs:read-write` scope for configurable glass-mind path

### Edge Function: `process-glass-inbox`
- Receives file content + filename
- Uses Lovable AI Gateway (gemini-3-flash-preview) with GLASS.md processing rules:
  1. Clean voice-to-text transcription errors
  2. Full narrative repair (resolve ambiguities, preserve nuance)
  3. Add [Intent Summary] at top
  4. Auto-tag with YAML frontmatter (#glass-feature, #task-pending, #idea, #lovable-chat, #cursor-chat, #web-save, #brand-philosophy, etc.)
  5. Extract any tasks/open-loops → return as structured JSON
- Returns: processed content + extracted backlog items
- Handles 429/402 errors properly

### Frontend (React)
- **New route `/glass-mind`** — Main dashboard, openable from system tray
- **Components:**
  - `GlassMindDashboard.tsx` — Layout with sections
  - `BacklogBoard.tsx` — Kanban columns (To Do / In Progress / Someday) reading from `wiki/backlog/*.md` files
  - `RecentFeed.tsx` — Last 20 processed items from `wiki/` with tags, clickable
  - `TagFilter.tsx` — Tag cloud / filter buttons
  - `ProcessInboxButton.tsx` — Scans raw/, sends each to edge function, writes processed files to wiki/, creates backlog items, shows Plan Preview before writing
  - `GlassMindConfig.tsx` — Settings: root path (auto-detect ~/glass-mind or OneDrive path), auto-process toggle, "Open Folder" button
- **Earned trust pattern**: Process Inbox shows a Plan Preview of proposed changes before writing any files

### Backlog File Format
```markdown
---
title: "Implement Glass Layer hover detection"
date: 2026-04-08
tags: [glass-feature, task-pending]
status: todo
source: raw/2026-04-08-voice-note.md
priority: medium
---

Full description of the task/idea extracted from the source file.
```

### glass-index.json Sidecar
- Written to glass-mind root after each Process Inbox run
- Contains: array of {path, title, tags, date, status, summary}
- Dashboard reads this for instant load, falls back to file scanning

## Files Changed/Created
1. `src-tauri/src/glass_mind.rs` — NEW (all Rust commands)
2. `src-tauri/src/main.rs` — MODIFY (add mod + register commands)
3. `src-tauri/capabilities/default.json` — MODIFY (add fs permissions)
4. `supabase/functions/process-glass-inbox/index.ts` — NEW (AI processing)
5. `src/pages/GlassMindDashboard.tsx` — NEW
6. `src/components/glass-mind/BacklogBoard.tsx` — NEW
7. `src/components/glass-mind/RecentFeed.tsx` — NEW
8. `src/components/glass-mind/TagFilter.tsx` — NEW
9. `src/components/glass-mind/ProcessInboxButton.tsx` — NEW
10. `src/components/glass-mind/GlassMindConfig.tsx` — NEW
11. `src/components/glass-mind/PlanPreview.tsx` — NEW (shows proposed changes before writing)
12. `src/lib/glass-mind-bridge.ts` — NEW (Tauri IPC wrappers)
13. `src/App.tsx` — MODIFY (add route)

## Transparency Promise
- All data stays in plain markdown files in raw/, wiki/, outputs/
- glass-index.json is just a cache — delete it and the dashboard rebuilds from files
- No database tables needed — everything is local filesystem
- Dashboard is a read/write layer, never the source of truth

## Phase 2 (later, after approval)
- File watcher (auto-process on drop)
- "Chat with my brain" (BrainChat using wiki/ as context)
- Daily Brief generation
- Ctrl+Shift+N global hotkey for quick thoughts
- Chrome extension "Save to Glass Mind" integration
