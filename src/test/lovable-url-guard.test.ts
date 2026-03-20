/**
 * Lovable URL Guard Test
 * 
 * Ensures NO user-facing references to lovable.app, lovableproject.com,
 * or "Lovable" branding leak into the codebase.
 * 
 * Exceptions:
 *   - src/integrations/lovable/ (SDK integration, not user-facing)
 *   - LOVABLE_API_KEY references (backend secret names)
 *   - lovable.dev gateway URLs in edge functions (backend infra)
 *   - .lovable/ directory (internal config)
 *   - src/docs/ and public/docs/ founder history docs
 */
import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync, statSync } from "fs";
import { join, relative } from "path";

const ROOT = join(__dirname, "../..");

// Directories to skip entirely
const SKIP_DIRS = new Set([
  "node_modules", ".git", "dist", ".lovable",
  "supabase/migrations", // auto-generated
]);

// Files/paths to skip (internal infrastructure, not user-facing)
const SKIP_PATTERNS = [
  /src\/integrations\/lovable\//,        // SDK
  /src\/integrations\/supabase\/client\.ts/, // auto-generated
  /src\/integrations\/supabase\/types\.ts/,  // auto-generated
  /src\/lib\/public-url\.ts$/,            // internal origin routing infra
  /\.env$/,                               // env file
  /src\/docs\//,                          // founder history
  /public\/docs\//,                       // founder docs
  /public\/extension\/content\.js$/,      // extension infra (domain detection)
  /src\/test\/public-url\.test\.ts$/,     // tests internal domain routing
  /src\/test\/edge-function-inventory\.test\.ts$/, // references patterns for validation
  /lovable-url-guard\.test\.ts$/,         // this file
  /\.png$|\.jpg$|\.ico$|\.svg$|\.mp4$/,   // binary files
  /\.icns$|\.woff2?$|\.ttf$/,
  /package\.json$|package-lock\.json$|bun\.lock/,
  /\.md$/,                                // docs are OK
];

// What we're looking for (user-facing leaks)
const FORBIDDEN_PATTERNS = [
  { regex: /lovable\.app/gi, label: "lovable.app URL" },
  { regex: /lovableproject\.com/gi, label: "lovableproject.com URL" },
];

// Additional check: "Lovable" as user-visible text (not in variable names or imports)
const LOVABLE_TEXT_PATTERN = /(?<!\w)Lovable(?!\w|_API|Api|Key|Auth|\.dev)/g;
const LOVABLE_TEXT_EXCEPTIONS = [
  /import.*from.*lovable/i,               // import statements
  /lovable\.dev/i,                         // gateway URLs (backend)
  /LOVABLE_API_KEY/,                       // secret name
  /lovableKey/,                            // variable name
  /lovableAuth/,                           // variable name  
  /createLovableAuth/,                     // function name
  /lovable-cloud-auth/,                    // package name
  /@lovable\.dev/,                         // npm scope
];

function collectFiles(dir: string, files: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const rel = relative(ROOT, full);

    // Skip directories
    if (SKIP_DIRS.has(entry) || SKIP_DIRS.has(rel)) continue;

    const stat = statSync(full);
    if (stat.isDirectory()) {
      // Check path-based skip
      const shouldSkip = [...SKIP_DIRS].some(s => rel.startsWith(s));
      if (!shouldSkip) collectFiles(full, files);
    } else {
      // Check file-based skip
      const shouldSkip = SKIP_PATTERNS.some(p => p.test(rel));
      if (!shouldSkip) files.push(full);
    }
  }
  return files;
}

describe("Lovable URL/Branding Guard", () => {
  const files = collectFiles(ROOT);

  it("should scan a reasonable number of files", () => {
    expect(files.length).toBeGreaterThan(10);
  });

  for (const { regex, label } of FORBIDDEN_PATTERNS) {
    it(`should have ZERO ${label} references in user-facing code`, () => {
      const violations: string[] = [];

      for (const file of files) {
        try {
          const content = readFileSync(file, "utf-8");
          const matches = content.match(regex);
          if (matches) {
            const rel = relative(ROOT, file);
            // Find line numbers
            const lines = content.split("\n");
            lines.forEach((line, i) => {
              if (regex.test(line)) {
                violations.push(`${rel}:${i + 1} → ${line.trim().substring(0, 100)}`);
              }
              regex.lastIndex = 0;
            });
          }
          regex.lastIndex = 0;
        } catch {
          // Binary file or permission issue, skip
        }
      }

      if (violations.length > 0) {
        console.error(`\n🚨 Found ${violations.length} ${label} violations:\n`);
        violations.forEach(v => console.error(`   ${v}`));
      }
      expect(violations).toHaveLength(0);
    });
  }

  it("should use getPublicOrigin() instead of window.location.origin for share links", () => {
    const violations: string[] = [];

    // Only check user-facing component/page files
    const uiFiles = files.filter(f => /\.(tsx|ts)$/.test(f) && !f.includes("public-url.ts") && !f.includes("test/"));

    // These patterns indicate window.location.origin used in share/display context
    const SHARE_CONTEXT = /(?:value=|writeText|share\(|href=|embed_code|Link:).*window\.location\.origin/;

    for (const file of uiFiles) {
      try {
        const content = readFileSync(file, "utf-8");
        const lines = content.split("\n");
        lines.forEach((line, i) => {
          if (SHARE_CONTEXT.test(line)) {
            violations.push(`${relative(ROOT, file)}:${i + 1} → ${line.trim().substring(0, 120)}`);
          }
        });
      } catch { /* skip */ }
    }

    if (violations.length > 0) {
      console.error(`\n🚨 Found ${violations.length} window.location.origin in share-link context (use getPublicOrigin()):\n`);
      violations.forEach(v => console.error(`   ${v}`));
    }
    expect(violations).toHaveLength(0);
  });

  it("should not have user-visible 'Lovable' branding text", () => {
    const violations: string[] = [];

    // Only check user-facing files (tsx, html)
    const uiFiles = files.filter(f => /\.(tsx|html)$/.test(f));

    for (const file of uiFiles) {
      try {
        const content = readFileSync(file, "utf-8");
        const lines = content.split("\n");

        lines.forEach((line, i) => {
          LOVABLE_TEXT_PATTERN.lastIndex = 0;
          if (LOVABLE_TEXT_PATTERN.test(line)) {
            // Check exceptions
            const isException = LOVABLE_TEXT_EXCEPTIONS.some(ex => ex.test(line));
            if (!isException) {
              violations.push(`${relative(ROOT, file)}:${i + 1} → ${line.trim().substring(0, 100)}`);
            }
          }
        });
      } catch {
        // skip
      }
    }

    if (violations.length > 0) {
      console.error(`\n🚨 Found ${violations.length} user-visible "Lovable" text:\n`);
      violations.forEach(v => console.error(`   ${v}`));
    }
    expect(violations).toHaveLength(0);
  });
});
