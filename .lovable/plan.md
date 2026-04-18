
# Glass Mind Chief of Staff Dashboard — Full Plan

## Phase 1 ✅ COMPLETE
- Config page with auto-detect root path
- File I/O Rust commands (read/write/list raw/wiki/backlog)
- Process Inbox with AI (edge function + Plan Preview)
- Recent Feed from wiki/
- Backlog Kanban from individual frontmatter files
- Ingest from Downloads button
- Web-save detection in edge function
- Path traversal security checks

## Phase 2 ✅ COMPLETE

### File Watcher
- `notify` crate watches raw/ for new files (Create/Modify events)
- Emits `glass-mind-new-file` Tauri event to frontend
- Toggle button in dashboard header (Watch/Watching LIVE badge)
- Auto-refreshes dashboard when new file lands

### BrainChat — "Chat with my Brain"
- Streaming edge function (`brain-chat`) using Gemini 3 Flash
- Gathers wiki/ + backlog/ context via `glass_mind_gather_context` Rust command
- Full SSE streaming with token-by-token rendering
- Markdown-rendered responses referencing actual notes
- Conversation memory within session

### Daily Brief
- Edge function (`daily-brief`) generates morning briefing
- Structured format: Top Priorities, Recent Activity, Connections, Open Loops, Suggested Focus
- One-click generate from "Brief" tab (default landing tab)
- Grounded in actual wiki/backlog content

### Quick Thought (Ctrl+Shift+N)
- Global hotkey Ctrl+Shift+N opens quick thought input
- Shows/focuses Glass AI window + opens inline textarea
- Drops to raw/ as timestamped markdown with frontmatter
- Ctrl+Enter to save, Esc to cancel
- Also available as button in dashboard

### New Files
- `supabase/functions/brain-chat/index.ts`
- `supabase/functions/daily-brief/index.ts`
- `src/components/glass-mind/BrainChat.tsx`
- `src/components/glass-mind/DailyBrief.tsx`
- `src/components/glass-mind/QuickThought.tsx`
- `src/components/glass-mind/FileWatcherToggle.tsx`

### Modified Files
- `src-tauri/src/glass_mind.rs` — Added watcher, quick thought, gather context commands
- `src-tauri/src/main.rs` — Registered new commands + Ctrl+Shift+N hotkey
- `src-tauri/Cargo.toml` — Added `notify` crate
- `src/lib/glass-mind-bridge.ts` — Added gatherContext, saveQuickThought
- `src/pages/GlassMindDashboard.tsx` — Full Phase 2 UI integration

## Transparency Promise
- All data stays in plain markdown files in raw/, wiki/, outputs/
- glass-index.json is just a cache — delete it and the dashboard rebuilds from files
- No database tables needed — everything is local filesystem
- Dashboard is a read/write layer, never the source of truth
- BrainChat context is read-only from wiki/ files
- Daily Brief is generated on-demand, not stored (unless you want to save it)

## Phase 3 (Future)
- Chrome extension "Save to Glass Mind" auto-ingest via watcher
- Daily Brief auto-generation on app launch
- BrainChat ability to create/update backlog items via tool calling
- Search across all wiki/ content
- Export conversation to raw/ from BrainChat
