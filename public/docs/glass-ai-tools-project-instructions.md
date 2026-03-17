# Instructions for New Lovable Project: Glass AI Tools

## What This Project Is
A standalone tools app branded as **Glass AI™ Tools**, hosted at **tools.glassai.dev**. Each tool is accessible via `/tools/:toolId`. No authentication is required to use the tools.

## IMPORTANT: Read This First
This project is **completely independent**. It has its own Lovable Cloud backend (automatically provisioned when you create the project). Do NOT connect to any external Supabase instance. Do NOT share authentication or database with any other project.

---

## Source Project
All UI code comes from the **Innov8 Executive Hub** project in this workspace. Use the cross-project tools to read and copy files from it. The project slug is `innov8-exec-hub`.

After copying files, you MUST:
1. Remove ALL references to "Innov8", "Executive Hub", "broker", or any healthcare/benefits industry branding
2. Replace with "Glass AI Tools" branding
3. Update all import paths to match this project's structure

---

## Route Structure
```
/                    → Tools grid (all available tools with search/filter)
/tools/:toolId       → Individual tool view (renders the tool component)
```

---

## Files to Copy from Executive Hub

### Shell & Registry

| Source File | Purpose | Notes |
|------------|---------|-------|
| `src/pages/EmbedTools.tsx` | Main tools grid page | Change routes from `/embed/tools` to `/tools`. Remove Innov8 branding. This is ~352 lines. |
| `src/data/brokerToolsData.ts` | Tool registry with metadata | ~1027 lines. Keep ONLY the tool IDs listed below. Remove all others. Rename file to `toolsData.ts`. |

**Tool IDs to keep** (remove everything else from the registry):
`report-studio`, `calls`, `pitch`, `meeting-summaries`, `trends`, `pdf-form-builder`, `voice`, `graphic-alchemy`, `testimonials`, `touchpoints`, `tools-sites`, `distribution`, `survey-studio`, `partners`, `booking-pages`

### Tool Components

All tool components live in `src/components/broker-tools/` in the source project. Copy them to `src/components/tools/` in this project.

#### Report Studio (13 files)
```
ReportStudio.tsx
ReportComposer.tsx
ReportCanvasComposer.tsx
ReportCanvasGrid.tsx
ReportCharts.tsx
ReportChatPanel.tsx
ReportModuleCard.tsx
ReportPDFDocument.tsx
ReportPDFPreview.tsx
ReportPreviewModal.tsx
ReportSectionEditor.tsx
ReportWorkflowProgress.tsx
VisualReportRenderer.tsx
```

#### Individual Tool Components (1 file each)
```
Calls.tsx
Pitch.tsx
GraphicAlchemy.tsx
Touchpoints.tsx
Partners.tsx
BrokerDistribution.tsx      → Rename to Distribution.tsx
LinkedInCampaignBuilder.tsx  → This is the "Voice" tool in the registry
Voice.tsx                    → Also exists; check which one the registry actually renders
BookingPages.tsx
MeetingTypesManager.tsx      → Used by BookingPages
BrandKitPanel.tsx            → Shared dependency used by multiple tools
EmailPreviewModal.tsx        → Shared dependency used by multiple tools
```

#### Testimonials (3 files)
```
TestimonialReels.tsx
TestimonialShowcase.tsx
AutoTestimonialPrompt.tsx
```

#### Sites (1 component + 8 sub-files)
```
BrokerSites.tsx              → Rename to Sites.tsx
site-elevate/                → Copy entire directory:
  ├── ChangeExplainer.tsx
  ├── LayoutStyleSelector.tsx
  ├── RenderText.tsx
  ├── SiteChat.tsx
  ├── SiteElevateWizard.tsx
  ├── SiteInterviewFlow.tsx
  ├── SitePreview.tsx
  └── SiteSuggestions.tsx
```

#### Route-Based Tools (in `src/pages/` of source project)
These tools are page-level components, not in the broker-tools directory:
```
src/pages/MeetingSummaries.tsx   → Meeting Notes tool
src/pages/Trends.tsx             → Trends tool
src/pages/PDFFormBuilder.tsx     → PDF Forms tool
src/pages/SurveyStudio.tsx       → Surveys tool
```
Copy these into `src/components/tools/` and convert them from pages to components (remove any page-level layout wrappers, auth guards, or navigation — just keep the tool UI).

### Shared UI Dependencies
```
src/components/ui/               → Full shadcn component library (copy entire directory)
src/hooks/use-toast.ts           → Toast hook
src/components/ui/toaster.tsx    → Toast renderer
src/components/ui/toast.tsx      → Toast primitives
```

### Design System
```
src/index.css                    → Copy design tokens, then rebrand colors (see Branding section)
tailwind.config.ts               → Copy Tailwind config, update colors to Glass AI palette
```

---

## NPM Dependencies Required

Install all of these:
```
@react-pdf/renderer
@tanstack/react-query
@hookform/resolvers
canvas-confetti
date-fns
framer-motion
fuse.js
html2canvas
jspdf
jszip
lucide-react
papaparse
pdfjs-dist
react-day-picker
react-dropzone
react-hook-form
react-markdown
recharts
sonner
xlsx
zod
```

---

## Backend Strategy

### This Project's Own Backend
This project uses its **own Lovable Cloud** backend. If any tool needs to persist data (drafts, generated reports, etc.), create tables in THIS project's database.

### Accessing Ecosystem Data (Only If Needed)
Some tools may reference data from the shared ecosystem (e.g., contacts, branding profiles). If a tool needs this:

1. Create an edge function in THIS project (e.g., `supabase/functions/proxy-ecosystem/index.ts`)
2. Store the ecosystem credentials as secrets:
   - `ECOSYSTEM_SUPABASE_URL` = `https://ymfmhegglhbibszrnhug.supabase.co`
   - `ECOSYSTEM_SERVICE_KEY` = (will need to be provided by the user)
3. The edge function reads from the ecosystem and returns data to the frontend
4. The frontend NEVER holds ecosystem credentials directly

**Tables that tools may reference** (in the ecosystem, not this project):
- `broker_branding`, `profiles` — branding/user context
- `calls` — Calls tool data
- `bookings`, `booking_pages`, `booking_availability` — Book a Call
- `broker_sites` — Sites tool
- `broker_client_lists` — Distribution/Outreach
- `composed_reports` — Report Studio
- `contacts`, `companies` — CRM references

**However**, for the initial build, make all tools work **standalone** with local state. Don't wire up ecosystem proxies until the user specifically asks for data persistence. Many of these tools can function purely client-side.

---

## Integration with Glass AI (Orchestrator)

Glass AI (the parent project at glassai.dev) launches these tools via iframe or URL. To support this integration:

### Receiving Context
Each tool should check for URL query parameters:
```typescript
const params = new URLSearchParams(window.location.search);
const userId = params.get('userId');
const context = params.get('context');
```

### Reporting Results Back
When a tool completes an action, post results to the parent window:
```typescript
window.parent.postMessage({
  type: 'tool-result',
  toolId: 'report-studio',
  data: { /* result payload */ }
}, '*');
```

This integration is **optional** — all tools must also work perfectly as standalone pages accessed directly.

---

## Branding

### Identity
- **App title**: `Glass AI™ Tools`
- **Page title format**: `{Tool Name} — Glass AI Tools`
- **Favicon**: Download from `https://glassai.dev/favicon.png` and save to `public/favicon.png`
- Use `™` on the first mention of "Glass AI" per page

### Color Palette
- **Background**: Dark navy (`hsl(222, 47%, 8%)` to `hsl(222, 47%, 12%)`)
- **Primary gradient**: Sky-to-indigo (`hsl(199, 89%, 48%)` → `hsl(243, 75%, 59%)`)
- **Accent**: Teal/cyan (`hsl(174, 60%, 51%)`)
- **Text**: White primary, slate-400 secondary
- **Cards**: `hsl(222, 30%, 14%)` with subtle border `hsl(222, 20%, 20%)`

### What to Scrub
- Remove ALL references to: "Innov8", "Executive Hub", "broker", "benefits", "healthcare", "insurance", "ACA", "GLP-1", "census", "renewal"
- Replace with generic professional language or "Glass AI" branding
- No references to `lovable.app` or `lovableproject.com` in any user-facing strings

### SEO / Meta Tags
```html
<title>Glass AI Tools — Professional AI-Powered Toolkit</title>
<meta name="description" content="Free professional tools powered by Glass AI. Reports, presentations, graphics, surveys, and more — no signup required.">
<meta property="og:url" content="https://tools.glassai.dev">
<meta property="og:site_name" content="Glass AI Tools">
<link rel="canonical" href="https://tools.glassai.dev">
```

---

## Architecture Summary

```
┌─────────────────────────────────────────┐
│  tools.glassai.dev (THIS PROJECT)       │
│                                         │
│  /              → Tool grid             │
│  /tools/:id     → Tool view             │
│                                         │
│  Own Lovable Cloud backend              │
│  No auth required                       │
│  Standalone + iframe-compatible         │
└──────────────┬──────────────────────────┘
               │ (optional, via edge functions)
               ▼
┌─────────────────────────────────────────┐
│  Ecosystem Supabase (ymfmheg...)        │
│  Read-only proxy for shared data        │
│  Accessed ONLY via edge functions       │
└─────────────────────────────────────────┘
```

---

## Build Order
1. Set up the project shell: routing, layout, design system
2. Copy and adapt the tool registry (`brokerToolsData.ts` → `toolsData.ts`)
3. Copy the tools grid page (`EmbedTools.tsx`) and wire up routing
4. Copy tool components one at a time, fixing imports as you go
5. Scrub all Innov8 branding
6. Test each tool renders correctly in standalone mode
7. Wire up postMessage integration for Glass AI orchestrator
