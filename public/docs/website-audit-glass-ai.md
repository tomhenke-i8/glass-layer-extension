# Glass AI — Website Audit Report
**Date:** March 14, 2026  
**Auditor:** Glass AI Website Audit Agent  
**Target:** https://innov8.healthcare (dom-navigator-buddy.lovable.app)

---

## Executive Summary

Glass AI's site has a strong landing page and dashboard experience, but the audit uncovered **7 critical issues**, **9 high-priority issues**, and **12 moderate issues** across broken links, dead-end flows, SEO gaps, and UX logic problems.

---

## 🔴 CRITICAL (Fix Immediately)

### C1. `/download-extension` returns 404
**Severity:** Critical  
**Impact:** The route exists in the codebase as `/download` but the navbar/landing page links to `/download-extension`. Users clicking "Download Extension" hit a dead end.  
**Fix:** Update all references from `/download-extension` to `/download`, or add a redirect.

### C2. `/auth` page fails to render for crawlers
**Severity:** Critical  
**Impact:** The authentication page returned a scraping failure (blank/timeout). If the page relies entirely on client-side JS with no SSR fallback, search engines will index an empty page. The auth page should at minimum render its shell (title, description, form skeleton) server-side.  
**Fix:** Ensure the auth page has proper meta tags and renders base HTML content even without JS.

### C3. `/demo` page fails to render for crawlers
**Severity:** Critical  
**Impact:** "See it in action" from the landing hero links to `/demo`, which fails to load for crawlers. This is a **primary conversion path** — if the demo page is broken or blank for bots, it damages SEO and link previews when shared on social media.  
**Fix:** Ensure `/demo` has an HTML shell with meta tags. If it uses heavy JS (e.g., live walkthrough), add a static preview/fallback.

### C4. `/privacy` page fails to render
**Severity:** Critical  
**Impact:** Privacy policy pages are **legally required** for apps collecting user data. If this page is blank for crawlers, it won't be indexed, which can trigger App Store / Chrome Web Store rejections and violate GDPR/CCPA requirements.  
**Fix:** Ensure privacy page renders server-side or has proper meta content.

### C5. `/support` page fails to render
**Severity:** Critical  
**Impact:** Support page is unreachable for crawlers. Users searching "Glass AI support" won't find it.  
**Fix:** Same as C2 — ensure basic HTML shell renders.

### C6. `/billing` page fails to render (even auth redirect)
**Severity:** Critical  
**Impact:** Protected route that should redirect to auth, but instead times out/fails. Even gated pages should gracefully redirect rather than hang.  
**Fix:** Ensure ProtectedRoute redirects to `/auth` cleanly with proper meta tags on the redirect.

### C7. 404 page links to `glassai.dev` instead of current domain
**Severity:** Critical  
**Impact:** The "Go to Dashboard" link on the 404 page points to `https://glassai.dev/dashboard` — a different domain. Users hitting a 404 get sent to a potentially non-functional or different site.  
**Fix:** Use relative paths (`/dashboard`) instead of absolute URLs with hardcoded domains.

---

## 🟠 HIGH (Fix Before Launch)

### H1. Sitemap is incomplete
**Severity:** High  
**Impact:** Only 4 URLs listed (`/`, `/auth`, `/download`, `/privacy`). Missing: `/demo`, `/dashboard`, `/marketplace`, `/templates`, `/roadmap`, `/support`, `/book/:slug`, `/s/:slug`. Google can't discover these pages.  
**Fix:** Generate a comprehensive sitemap with all public and browsable routes.

### H2. Sitemap references `innov8.healthcare` but site serves from `lovableproject.com`
**Severity:** High  
**Impact:** Domain mismatch. The sitemap points to `innov8.healthcare` URLs but the published site is on `dom-navigator-buddy.lovable.app`. Until custom domain is configured, Google sees a mismatch.  
**Fix:** Either configure the custom domain or update sitemap to match the actual serving domain.

### H3. Landing page missing footer with legal links
**Severity:** High  
**Impact:** No visible footer with Privacy Policy, Terms of Service, or Contact links on the landing page. Required for legal compliance and trust signals.  
**Fix:** Add a footer section with links to `/privacy`, `/support`, and a Terms of Service page.

### H4. No Terms of Service page exists
**Severity:** High  
**Impact:** The site has a Privacy Policy but no Terms of Service. Required for a SaaS product collecting payment.  
**Fix:** Create `/terms` route with Terms of Service content.

### H5. Marketplace is empty — shows "No agents published yet"
**Severity:** High  
**Impact:** A publicly accessible page with zero content looks like an unfinished product. New visitors browsing will see this and lose confidence.  
**Fix:** Either seed with system templates (Patent Assistant, Website Audit, etc.) or gate marketplace behind auth until populated.

### H6. "Get Started Free" button text truncated on smaller viewports
**Severity:** High  
**Impact:** Screenshot shows "Get Started Fr..." truncated in the top-right nav. Button text is clipped.  
**Fix:** Use responsive text or abbreviate to "Get Started" on small viewports.

### H7. Dashboard accessible without auth shows preview banner
**Severity:** High  
**Impact:** The `BrowsableRoute` wrapper shows the dashboard to unauthenticated users with a "sign up free" banner. This is intentional, but the Quick Actions (Share Something, Plan an Event, etc.) are clickable — do they work without auth? If they dead-end, this is a conversion killer.  
**Fix:** Ensure unauthenticated quick actions either prompt sign-up or provide a meaningful preview.

### H8. Duplicate "Create a Video" cards on dashboard
**Severity:** High  
**Impact:** "Create a Video" appears in both "Quick Actions" AND "Create Together" sections — confusing redundancy. Users see the same task twice.  
**Fix:** Differentiate or consolidate. Quick Actions should be distinct from Create Together.

### H9. Duplicate "Share Something" cards on dashboard
**Severity:** High  
**Impact:** Same issue — "Share Something" appears in both Quick Actions and Create Together sections.  
**Fix:** Same as H8 — consolidate or differentiate descriptions.

---

## 🟡 MODERATE (Fix in Next Sprint)

### M1. No canonical tags detected
**Severity:** Moderate  
**Impact:** Without canonical tags, search engines may index both `lovableproject.com` and `innov8.healthcare` versions, splitting SEO authority.  
**Fix:** Add `<link rel="canonical">` tags in `index.html` or per-route.

### M2. No Open Graph / social meta tags on landing page
**Severity:** Moderate  
**Impact:** Sharing the site on LinkedIn, Twitter, or iMessage shows no preview card (title, description, image). Kills shareability.  
**Fix:** Add OG tags: `og:title`, `og:description`, `og:image`, `twitter:card`.

### M3. Landing page hero has excessive empty space above fold
**Severity:** Moderate  
**Impact:** Screenshot shows ~100px of empty dark space above the "Runs on your Mac" badge. Valuable above-fold real estate wasted.  
**Fix:** Reduce top padding or move the badge higher.

### M4. Three colored dots (●) for trust indicators are hard to read
**Severity:** Moderate  
**Impact:** "Runs locally on your Mac" / "No exposed ports" / "Per-action consent" use tiny colored dots that are barely visible against the dark background. Low contrast, low readability.  
**Fix:** Use higher-contrast icons or larger badges.

### M5. Navigation doesn't include all key pages
**Severity:** Moderate  
**Impact:** Top nav shows: Features, Use Cases, Demo, Chat, Sign In, Get Started. Missing: Pricing/Billing, Marketplace, Support.  
**Fix:** Add Pricing and Marketplace to the navbar.

### M6. No structured data (JSON-LD)
**Severity:** Moderate  
**Impact:** No SoftwareApplication, Organization, or FAQ schema markup. Reduces chances of rich search results.  
**Fix:** Add JSON-LD for `SoftwareApplication` type with pricing, rating, and description.

### M7. Sidebar nav labels don't match mental model
**Severity:** Moderate  
**Impact:** Dashboard sidebar shows: Home, My Creations, People, Schedule, Settings. "People" is vague — is it contacts? Team? Friends? "Schedule" could mean calendar, appointments, or agent scheduling.  
**Fix:** Use clearer labels: "Contacts" instead of "People", "Calendar" or "Bookings" instead of "Schedule".

### M8. "Simple" toggle at bottom of sidebar is unlabeled
**Severity:** Moderate  
**Impact:** Screenshot shows a "Simple" label at the bottom of the sidebar with no context. What does it toggle? OpenClaw mode? Simplified view? No tooltip or explanation.  
**Fix:** Add a tooltip or label explaining what "Simple" does.

### M9. robots.txt allows all crawlers but some pages fail to render
**Severity:** Moderate  
**Impact:** robots.txt says "Allow: /" but 5 out of 10 pages tested fail to render for crawlers. This means Google will attempt to index them and get errors, potentially hurting site quality signals.  
**Fix:** Either fix rendering for all public pages or add `Disallow:` rules for auth-gated pages.

### M10. `Pro+` link in marketplace points to `/billing` (gated)
**Severity:** Moderate  
**Impact:** The "Publishing requires Pro+" link on the marketplace page sends users to `/billing`, which requires auth. Unauthenticated users hit a dead end.  
**Fix:** Link to a public pricing page instead, or show pricing inline.

### M11. No loading/skeleton states visible on marketplace
**Severity:** Moderate  
**Impact:** Marketplace page shows "No agents published yet" immediately — no loading state. If the database query is slow, users see flash-of-empty-state.  
**Fix:** Add a skeleton/loading state before showing the empty message.

### M12. Sitemap URL path mismatch: `/download` vs actual route
**Severity:** Moderate  
**Impact:** Sitemap lists `/download` but the actual route in App.tsx is also `/download`. However, some internal links reference `/download-extension`. Inconsistency.  
**Fix:** Audit all internal links to use `/download` consistently.

---

## 📊 Summary by Category

| Category | Critical | High | Moderate | Total |
|----------|----------|------|----------|-------|
| Broken Links / 404s | 2 | 0 | 1 | 3 |
| Rendering Failures | 4 | 0 | 1 | 5 |
| SEO | 0 | 2 | 4 | 6 |
| UX Logic / Dead Ends | 1 | 4 | 3 | 8 |
| Legal / Compliance | 0 | 2 | 0 | 2 |
| Content / Copy | 0 | 1 | 3 | 4 |
| **Total** | **7** | **9** | **12** | **28** |

---

## 🎯 Recommended Fix Order

### Immediate (this week)
1. **C7** — Fix 404 page hardcoded domain (5 min)
2. **C1** — Fix `/download-extension` → `/download` links (10 min)
3. **H6** — Fix truncated "Get Started" button (5 min)
4. **H8/H9** — Deduplicate dashboard cards (15 min)

### Before launch
5. **C2-C6** — Fix all rendering failures for public pages (meta tags, SSR shells)
6. **H1** — Complete the sitemap
7. **H3/H4** — Add footer and Terms of Service
8. **H5** — Seed marketplace with system templates
9. **M2** — Add Open Graph meta tags
10. **M6** — Add JSON-LD structured data

### Next sprint
11. **M1** — Canonical tags
12. **M5** — Expand navigation
13. **M7/M8** — Improve sidebar labels
14. **M3/M4** — Visual polish on landing page

---

## Methodology

- **Crawl Tool:** Firecrawl (markdown + screenshot extraction)
- **Pages Tested:** 10 (landing, auth, dashboard, demo, download-extension, privacy, support, billing, settings, marketplace)
- **Analysis Model:** Gemini 2.5 Pro (UX reasoning), manual code inspection
- **Standards Referenced:** WCAG 2.1, Google SEO Starter Guide, SaaS best practices
