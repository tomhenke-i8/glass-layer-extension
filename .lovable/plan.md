

# Merge Plan: 3 Sibling Projects into UniCoach

## Summary

Pull files from **Web Navigator AI**, **UniCoach Guide**, and **Web Whisperer** into this project, consolidate the routing, upgrade the `plan-steps` edge function, and add the extension download page.

---

## New Dependencies

- `framer-motion` — used by Navigator's landing pages, extension components, and download page
- `jszip` — used by Whisperer's download page
- `file-saver` — used by Whisperer's download page

---

## Files to Create (copy from sibling projects)

### From Web Navigator AI
| Target | Source |
|--------|--------|
| `src/components/extension/GuidancePanel.tsx` | GuidancePanel with confidence scores, skip/pause/resume |
| `src/components/extension/ExtensionPopup.tsx` | Extension popup wrapper with tabs (coach/report/settings) |
| `src/components/extension/GoalInput.tsx` | Goal input with voice support |
| `src/components/extension/QuickActions.tsx` | Quick action buttons (replaces existing `src/components/QuickActions.tsx` in purpose — but that file is dashboard quick actions, so keep both) |
| `src/components/landing/Hero.tsx` | Landing hero section |
| `src/components/landing/Features.tsx` | Features grid section |
| `src/components/landing/CTA.tsx` | CTA section |
| `src/components/landing/UseCases.tsx` | Use cases section |
| `src/components/landing/Navbar.tsx` | Landing page navbar |
| `src/pages/LandingPage.tsx` | Assembled landing page (adapted from Navigator's Index.tsx) |

### From UniCoach Guide
| Target | Source |
|--------|--------|
| `src/lib/extension-bridge.ts` | Chrome messaging abstraction with mock fallbacks |
| `src/components/CoachingPanel.tsx` | Full coaching session UI with extension-bridge integration |
| `src/pages/SettingsPage.tsx` | Privacy tiers, AI style, hotkeys, report time |
| `src/pages/AchievementsPage.tsx` | Gamification/badges page |
| `src/pages/SharingPage.tsx` | Session sharing/export page |

### From Web Whisperer
| Target | Source |
|--------|--------|
| `public/extension/manifest.json` | Overwrite — Whisperer's cleaner Manifest V3 |
| `public/extension/background.js` | Overwrite — Whisperer's service worker |
| `public/extension/content.js` | Overwrite — Shadow DOM overlay with FAB + coaching panel |
| `public/extension/content.css` | Overwrite — cleaner isolation styles |
| `public/extension/popup.html` | Overwrite — Whisperer's popup |
| `public/extension/popup.js` | Overwrite — Whisperer's popup logic |
| `src/pages/DownloadExtension.tsx` | JSZip-based extension download page |

---

## Files to Modify

### `src/App.tsx` — New Route Structure
```
/ → LandingPage (public marketing, no AppShell)
/dashboard → Dashboard (existing, wrapped in AppShell)
/coach → CoachingPanel page (from Guide, wrapped in AppShell)
/sessions → SessionsPage (existing, wrapped in AppShell)
/reports → ReportsPage (existing, wrapped in AppShell)
/settings → SettingsPage (from Guide, wrapped in AppShell)
/achievements → AchievementsPage (from Guide, wrapped in AppShell)
/sharing → SharingPage (from Guide, wrapped in AppShell)
/extension → ExtensionPage (existing, wrapped in AppShell)
/download → DownloadExtension (from Whisperer, no AppShell)
```

### `src/components/AppShell.tsx` — Add Nav Items
Add links for: Coach, Settings, Achievements, Sharing, Download. Update Dashboard link to `/dashboard`.

### `supabase/functions/plan-steps/index.ts` — Upgrade with Navigator's Logic
- Increase element limit from 50 → 100
- Add `selector`, `viewport`, `placeholder`, `href` to element descriptions
- Use Navigator's richer system prompt (with `targetSelector`, `actionType`, `expectedOutcome`, `confidence`)
- Add `mode` parameter: `"navigate"` (precise selectors, default) vs `"coach"` (life-coach broader guidance)
- Keep backward-compatible response shape (still return `steps`, `canAchieve`)
- Add structured output format with `plan` wrapper for Navigator compatibility

---

## Edge Function Consolidation

- **plan-steps**: Upgraded (absorbs Navigator's `ai-guidance` + Guide's coaching mode)
- **log-session**: Keep as-is
- **daily-report**: Keep as-is
- No new edge functions created

---

## What is NOT changed
- No design tokens modified
- No new DB tables
- No renaming of "UniCoach" in extension files
- Existing dashboard components (`StatsCard`, `RecentSessions`, existing `QuickActions`) untouched

