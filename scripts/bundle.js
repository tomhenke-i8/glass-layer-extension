/**
 * Sea Glass — zip `dist/` for Chrome Web Store or QA.
 * Output: artifacts/Glass-Layer-Sea-Glass-v{manifestVersion}-{utcTimestamp}.zip
 *
 * Run after: vite build
 */

'use strict';

const fs = require('fs');
const path = require('path');
const AdmZip = require('adm-zip');

const root = path.join(__dirname, '..');
const distDir = path.join(root, 'dist');
const manifestPath = path.join(distDir, 'manifest.json');
const TOKEN_RE = /^vite-build-token\.(js|mjs|cjs)$/i;

function addDistToZip(zip, absDir, baseDir) {
  for (const ent of fs.readdirSync(absDir, { withFileTypes: true })) {
    const name = ent.name;
    if (name.startsWith('.')) continue;
    if (TOKEN_RE.test(name)) continue;
    const abs = path.join(absDir, name);
    const rel = path.relative(baseDir, abs).split(path.sep).join('/');
    if (ent.isDirectory()) addDistToZip(zip, abs, baseDir);
    else zip.addFile(rel, fs.readFileSync(abs));
  }
}

if (!fs.existsSync(manifestPath)) {
  console.error('[Sea Glass] dist/manifest.json missing — run `npm run build` or `vite build` first.');
  process.exit(1);
}

let version = '0.0.0';
try {
  version = JSON.parse(fs.readFileSync(manifestPath, 'utf8')).version || version;
} catch (e) {
  console.warn('[Sea Glass] Could not read version from dist/manifest.json:', e.message);
}

const ts = new Date().toISOString().replace(/\D/g, '').slice(0, 14);
const zipName = `Glass-Layer-Sea-Glass-v${version}-${ts}.zip`;
const artifactsDir = path.join(root, 'artifacts');
fs.mkdirSync(artifactsDir, { recursive: true });
const outPath = path.join(artifactsDir, zipName);

const zip = new AdmZip();
addDistToZip(zip, distDir, distDir);
zip.writeZip(outPath);

console.log(`[Sea Glass] Artifact ready — ${outPath}`);
