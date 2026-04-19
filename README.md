# Glass Layer Extension

Browser extension for the Glass AI ecosystem. Captures DOM context, executes agent actions, and bridges the live web with the Glass AI orchestrator.

## Install (developer mode)

1. Open `chrome://extensions` (or `edge://extensions`)
2. Enable **Developer mode** (top-right toggle)
3. Click **Load unpacked**
4. Select this folder

## Scripts

- `npm run version:bump` — bump manifest patch version
- `npm run watch:version` — auto-bump on file changes
- `npm run package` — zip into a distributable

## Architecture

Pure Manifest V3 — no build step. Strategy docs live at `..\glass-mind\architecture\`.

- Orchestrator (Brain): https://glassai.dev
- Execution layer (Hands): Virtual Team Builder

Slimmed from a hybrid web-app/extension to pure MV3 on 2026-04-18.
