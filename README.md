# Glass Layer — Chrome Extension

A visual guidance system for the web. Uses a Shadow DOM to stay fully isolated from website styles.

---

## How to Install (Developer Mode)

1. Open Chrome and go to: `chrome://extensions`
2. Enable **Developer mode** (toggle in the top-right corner)
3. Click **"Load unpacked"**
4. Select the `Glass-Layer-Extension` folder
5. The extension is now active

---

## How to Use

1. Navigate to: `https://www.linkedin.com/psettings/privacy`
2. The **Glass Layer** chat box will appear in the bottom-right corner
3. Click **"Start Glass Guide ✦"**
4. Follow the pulsing blue spotlight through each step
5. After each step, click **"I clicked it — next step ›"** to advance

---

## Adding a PNG Icon (Required for Chrome)

Chrome requires `.png` icons (the SVG is provided as a source). To generate PNGs:

**Option A — Free online tool:**
1. Open https://svgtopng.com
2. Upload `icons/icon.svg`
3. Export at sizes: **16×16**, **48×48**, **128×128**
4. Save as `icons/icon16.png`, `icons/icon48.png`, `icons/icon128.png`

**Option B — Keep it simple (temporary):**
You can temporarily remove the `"icons"` block from `manifest.json` — Chrome will use a default icon and the extension will still work.

---

## File Structure

```
Glass-Layer-Extension/
├── manifest.json       Chrome extension config (Manifest V3)
├── content.js          Main engine — Shadow DOM, spotlight, MutationObserver
├── styles.css          All UI styles (injected into Shadow Root)
├── workflows.json      Step definitions — add new workflows here
├── icons/
│   ├── icon.svg        Source icon (convert to PNG before loading)
│   ├── icon16.png      (generate from SVG)
│   ├── icon48.png      (generate from SVG)
│   └── icon128.png     (generate from SVG)
└── README.md
```

---

## Adding a New Workflow

Open `workflows.json` and add a new entry to the `"workflows"` array:

```json
{
  "id": "my-new-workflow",
  "name": "Human-readable name",
  "description": "What this workflow does.",
  "trigger": {
    "urlPattern": "example.com/some-settings-page"
  },
  "steps": [
    {
      "id": 1,
      "selector": "button.save-btn",
      "fallbackSelectors": ["#save", "[data-test='save']"],
      "instruction": "Click the Save button.",
      "actionType": "click",
      "waitForNavigation": false
    },
    {
      "id": 2,
      "selector": null,
      "instruction": "All done!",
      "actionType": "done",
      "waitForNavigation": false
    }
  ]
}
```

No code changes needed — just save the file and reload the extension.

---

## Architecture Notes

| Concept | Implementation |
|---|---|
| Style isolation | Shadow DOM (`attachShadow({ mode: 'open' })`) |
| Spotlight position | `getBoundingClientRect()` + `position: fixed` |
| Click passthrough | `pointer-events: none` on spotlight overlay |
| Dynamic elements | `MutationObserver` watches DOM until element appears |
| State persistence | `chrome.storage.local` — survives page refresh |
| LinkedIn SPA nav | Second `MutationObserver` watching URL changes |

---

*Built with Glass Layer v1.0*

