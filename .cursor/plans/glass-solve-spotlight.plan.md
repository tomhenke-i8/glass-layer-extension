# Glass Layer Solve: spotlight / highlight not appearing

## Context refresh

- **Earlier “nothing happens” / empty roadmap** may have been **before** recent `brain-handlers.js` + `content.js` roadmap fixes. Your latest run shows **correct step text** and goal/action copy, plus `[Solve→Roadmap] … (brain_roadmap)` — so the **roadmap + chat path is largely fixed**.
- **Current problem**: UI says “Follow the highlighted control” / “Take me there” but **no ring on the real Donate button** on the host page (Texas Tribune).

## How highlighting works (content script)

After Brain returns, [`submitUniversalIntentFromBar`](content.js) calls [`universalApplyFirstSpotlight(result)`](content.js), which:

1. If `glActiveRoadmap.steps[0].cssSelector` is set → [`trySpotlightCssSelector`](content.js) (uses [`deepQuerySelector`](content.js) + portal scan + hydration wait).
2. Else → [`applyBrainSpotlightFromResultWithTrace`](content.js) (top-level `cssSelector` / `educationHighlightSelector`).
3. If still no spotlight and `intentKind !== 'general'` → [`fuzzyFindInteractiveForSherpaAction`](content.js) using [`extractSherpaActionLabelFromStep(first)`](content.js).

So a **wrong or non-resolving CSS selector** plus a **fuzzy pass that does not score high enough** yields **no visible ring**, even when the **written instructions are correct**.

## Likely causes (Texas Tribune–style pages)

1. **Model selector does not match live DOM** (stale class, wrong `nth-of-type`, typo, or selector targets a hidden duplicate with 0×0 layout).
2. **Fuzzy backup under-matches long step text vs short control labels**: [`extractSherpaActionLabelFromStep`](content.js) may use the **whole first line** (e.g. “1. Click the Donate button…”) as the `actionLabel`. [`fuzzyFindInteractiveForSherpaAction`](content.js) requires [`bestScore >= 55`](content.js). A **single** shared token (e.g. “donate”) against label text **“donate”** can produce **low partial scores** (~`hits * 12`), **below 55**, so fuzzy returns **null** even though the intent is obvious.
3. **Portal / shadow / iframe**: control is not in the tree [`deepQuerySelector`](content.js) or [`collectDeepMatchingElements`](content.js) searches (less common for a header link, but worth ruling out).
4. **Deferred spotlight** ([`whenTargetPaintedOrTimeout`](content.js) inside [`trySpotlightCssSelector`](content.js)): if the first synchronous paint check fails and the async callback never runs in edge cases, the ring might never appear (verify second).

## Recommended fixes (priority order)

### A. Strengthen fuzzy fallback for “long instruction, short button text” (high impact)

In [`content.js`](content.js):

- **`extractSherpaActionLabelFromStep`**: Prefer **quoted phrases**, **nouns after “Click …”**, or **last meaningful clause**; optionally run **keyword extraction** (e.g. significant tokens: `donate`, `subscribe`, `sign`, `menu`) and try fuzzy with **short labels** built from 1–3 keywords, not only the full first line.
- **`fuzzyFindInteractiveForSherpaAction`**: Add scoring paths for **strong single-token** overlap on **short** `elementSherpaInteractiveLabel` (e.g. button text length &lt; 20) or **lower threshold** when one high-signal token matches (`donate`, `subscribe`, etc.).
- Optional: **second pass** using existing [`findByText`](content.js) / semantic helpers with the **best keyword** from the step.

### B. Selector repair / heuristic chain when AI selector misses

After `trySpotlightCssSelector` fails for roadmap step 0:

- Try a **small ordered list** of safe patterns derived from intent + step text, e.g. `a[href*="donate" i]`, `[aria-label*="donate" i]`, `header a`, scoped to `document` with existing deep + portal scan (avoid overly broad selectors on wrong sites — gate by keywords in intent).

### C. Observability

- When all spotlight paths fail, [`ingestNeuralReasoning`](content.js) a **one-line** summary: attempted selector + “fuzzy miss” so the Reasoning log explains why there is no ring (helps confirm hypothesis B vs A).

### D. Brain-side (optional)

- In [`brain-handlers.js`](brain-handlers.js), reinforce **header Donate** patterns for news sites and require **duplicate** selectors: `a[href*="donate"]` + visible text check in prompt (does not fix bad model output alone but reduces frequency).

## Verification

- Texas Tribune (or similar): Solve “How do I subscribe…” → **ring** on visible **DONATE** in header.
- Regression: LinkedIn / other flows still spotlight correctly.
- DevTools: confirm **one** element match for logged selector; if 0 matches, fuzzy or heuristics should still find the yellow button.

## Relation to prior “empty roadmap” plan

Keep **normalization / synthetic step text** items if you still see empty checklists in other scenarios; for **this** screenshot, **spotlight/fuzzy/heuristic** work is the right focus.
