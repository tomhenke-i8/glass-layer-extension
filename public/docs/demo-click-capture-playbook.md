# Glass Layer Demo Click-Capture Playbook (No Guessing)

## Goal
Create walkthrough videos with **exact highlight targets** by recording real clicks first, then rendering from captured anchors.

---

## Recommended Workflow (Deterministic)

### 1) Capture first, render second
Do **not** place highlight coordinates manually in the video step list.

Record each step using **Watch Me** mode:

1. Start Watch Me recording.
2. Perform the task on real pages at normal speed.
3. For each intended step, click the exact target once.
4. Stop recording and export the captured step data.

Each step should include:
- URL
- Selector (or best element fingerprint)
- Element bounding box (`x`, `y`, `w`, `h`) at capture time
- Scroll position
- Bubble placement (`left` or `right` of target)

---

### 2) Freeze visual references
For every captured step:

1. Re-open the captured URL.
2. Apply the same viewport size used during capture.
3. Take a screenshot.
4. Bind screenshot + step anchor together.

This prevents drift from responsive layout differences.

---

### 3) Render rules for cleaner UX

- **Page arrives first** (no overlay for first 500–900ms)
- Highlight then **fades in** (220–380ms)
- Explanation bubble is always visible and placed on the same side as defined in capture
- Keep bubble edge near target so target + text are visible in one glance
- Transition between pages with 600–900ms crossfade
- Hold each step 3.5–5.0s

---

## Bubble Placement Standard

Use these rules so the box stays consistently nearby:

1. Default bubble side = `right` of target.
2. If right side has less than 320px free, switch to `left`.
3. Keep vertical center aligned to target center when possible.
4. Maintain 16–24px gap from target edge.
5. Clamp bubble inside safe margins (24px desktop / 16px mobile).

---

## Fallback Hierarchy (when selector fails)

1. Primary selector from capture
2. Text + role match
3. Nearby structural anchor (parent card/section)
4. Last-known bounding box on same screenshot

If all fail, mark step as `needs_recap` (never silently guess).

---

## QA Checklist (must pass before export)

- [ ] Every step target is centered inside ring
- [ ] Bubble and target visible together in all steps
- [ ] No step begins with overlay already on
- [ ] Transition speed feels smooth (no hard cuts)
- [ ] No guessed coordinates flagged in build log

---

## Suggested Capture Data Shape

```json
{
  "flow_id": "uspto_trademark_walkthrough",
  "viewport": { "width": 1440, "height": 900 },
  "steps": [
    {
      "id": "step_01",
      "url": "https://www.uspto.gov/trademarks",
      "selector": "a[href*='search-trademarks']",
      "bbox": { "x": 412, "y": 536, "w": 252, "h": 54 },
      "bubble_side": "right",
      "copy": "Click Search trademarks to check availability first."
    }
  ]
}
```

Use this capture output as the **only** source for highlight placement.
