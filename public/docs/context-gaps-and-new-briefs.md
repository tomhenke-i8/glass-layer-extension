# Glass AI — Context Gaps & New Summary Briefs to Add

These are the missing docs that will make AI handoffs more reliable and reduce ambiguity.

---

## 1) Capability Boundaries Matrix (Critical)

**File:** `public/docs/capability-boundaries-matrix.md`  
**Why needed:** AI often over-promises if boundaries are implicit.

Include:
- What is fully supported now
- What is partially supported
- What is intentionally out-of-scope
- Required dependencies per capability

---

## 2) Canonical Data Contract Map

**File:** `public/docs/data-contract-map.md`  
**Why needed:** Prevents drift across task outputs, tool outputs, CRM writes, and automation triggers.

Include:
- Core entities and ownership
- Key payload schemas
- Event names and trigger conditions
- Validation rules and failure behavior

---

## 3) Glass Layer UX Spec (Single Source)

**File:** `public/docs/glass-layer-ux-spec.md`  
**Why needed:** Overlay behavior currently lives in scattered decisions.

Include:
- Visual modes (demo vs production guidance)
- Timing rules (page-first, fade-in, hold, fade-out)
- Bubble placement algorithm and safe zones
- Highlight taxonomy (ring, spotlight, arrow, dot, click-zone)
- Accessibility constraints (motion reduction, contrast)

---

## 4) Demo Capture & Rendering SOP

**File:** `public/docs/demo-capture-render-sop.md`  
**Why needed:** Removes guesswork in video production and coordinate mapping.

Include:
- Capture protocol (real clicks first)
- Required metadata per step
- Selector fallback logic
- QA pass/fail checklist

---

## 5) Prompting & Tone Contract

**File:** `public/docs/ai-tone-and-prompting-contract.md`  
**Why needed:** Keeps assistants aligned with product voice and operating principles.

Include:
- Brand voice examples
- Do/Don’t phrasing
- Decision-making rubric (when to ask vs default)
- Structured response templates for common request types

---

## 6) Release Readiness Checklist

**File:** `public/docs/release-readiness-checklist.md`  
**Why needed:** Standardizes quality gates before public demos or growth pushes.

Include:
- UX, performance, reliability, analytics, and compliance checks
- Required screenshots/video proof points
- Rollback and incident path

---

## Suggested Build Order

1. `glass-layer-ux-spec.md`  
2. `demo-capture-render-sop.md`  
3. `capability-boundaries-matrix.md`  
4. `data-contract-map.md`  
5. `ai-tone-and-prompting-contract.md`  
6. `release-readiness-checklist.md`
