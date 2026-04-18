/**
 * Increments the patch segment of manifest.json (e.g. 2.3.0 → 2.3.1, 9.31 → 9.31.1).
 * Run: node scripts/bump-manifest-patch.js
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function bumpManifestAt(manifestPath) {
  const raw = fs.readFileSync(manifestPath, "utf8");
  const manifest = JSON.parse(raw);
  const parts = String(manifest.version || "0.0.0").split(".");
  while (parts.length < 3) parts.push("0");
  const patch = Number.parseInt(parts[2], 10);
  parts[2] = Number.isFinite(patch) ? String(patch + 1) : "1";
  manifest.version = parts.join(".");
  fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
  const rel = path.relative(path.join(__dirname, ".."), manifestPath);
  console.log(`[Glass Layer] ${rel} version → ${manifest.version}`);
}

const rootManifest = path.join(__dirname, "..", "manifest.json");
const extensionManifest = path.join(__dirname, "..", "public", "extension", "manifest.json");

bumpManifestAt(rootManifest);
if (fs.existsSync(extensionManifest)) {
  bumpManifestAt(extensionManifest);
}
