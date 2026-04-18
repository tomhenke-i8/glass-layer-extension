/**
 * Watches source files; on change, bumps manifest.json patch version.
 * Run: node scripts/watch-bump-version.js
 */

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const root = path.join(__dirname, '..');
const bumpScript = path.join(__dirname, 'bump-manifest-patch.js');
const watched = ['content.js', 'background.js', 'brain-handlers.js', 'brain.js', 'popup.js', 'styles.css', 'workflows.json'];

let debounce = null;

function bump() {
  clearTimeout(debounce);
  debounce = setTimeout(() => {
    spawnSync(process.execPath, [bumpScript], { cwd: root, stdio: 'inherit' });
  }, 200);
}

watched.forEach((name) => {
  const fp = path.join(root, name);
  try {
    fs.watchFile(fp, { interval: 400 }, (cur, prev) => {
      if (cur.mtimeMs === prev.mtimeMs) return;
      bump();
    });
  } catch (e) {
    console.warn('[watch-bump-version] skip', name, e.message);
  }
});

console.log('[Glass Layer] watch-bump-version: patch bump on save for:', watched.join(', '));
console.log('Press Ctrl+C to stop.');
