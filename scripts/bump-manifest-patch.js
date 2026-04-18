/**
 * Increments the patch segment of manifest.json files.
 * Bumps both /manifest.json (root) and /public/extension/manifest.json.
 * Run: node scripts/bump-manifest-patch.js
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const targets = [
  path.join(__dirname, '..', 'manifest.json'),
  path.join(__dirname, '..', 'public', 'extension', 'manifest.json'),
];

for (const manifestPath of targets) {
  if (!fs.existsSync(manifestPath)) {
    console.warn(`[Glass Layer] skip (missing): ${manifestPath}`);
    continue;
  }
  const raw = fs.readFileSync(manifestPath, 'utf8');
  const manifest = JSON.parse(raw);
  const parts = String(manifest.version || '0.0.0').split('.');
  while (parts.length < 3) parts.push('0');
  const patch = Number.parseInt(parts[parts.length - 1], 10);
  parts[parts.length - 1] = Number.isFinite(patch) ? String(patch + 1) : '1';
  manifest.version = parts.join('.');
  fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
  console.log(`[Glass Layer] ${path.relative(path.join(__dirname, '..'), manifestPath)} → ${manifest.version}`);
}
