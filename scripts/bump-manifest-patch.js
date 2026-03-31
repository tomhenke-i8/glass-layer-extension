/**
 * Increments the patch segment of manifest.json (e.g. 2.3.0 → 2.3.1).
 * Run: node scripts/bump-manifest-patch.js
 */

const fs = require('fs');
const path = require('path');

const manifestPath = path.join(__dirname, '..', 'manifest.json');
const raw = fs.readFileSync(manifestPath, 'utf8');
const manifest = JSON.parse(raw);
const parts = String(manifest.version || '0.0.0').split('.');
while (parts.length < 3) parts.push('0');
const patch = Number.parseInt(parts[2], 10);
parts[2] = Number.isFinite(patch) ? String(patch + 1) : '1';
manifest.version = parts.join('.');
fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
console.log(`[Glass Layer] manifest version → ${manifest.version}`);
