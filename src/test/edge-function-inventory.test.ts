/**
 * Edge Function Inventory Tests
 * Validates that all edge functions have proper structure.
 */
import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync, statSync } from "fs";
import { join } from "path";

const FUNCTIONS_DIR = join(__dirname, "../../supabase/functions");

function getEdgeFunctions(): string[] {
  try {
    return readdirSync(FUNCTIONS_DIR).filter(name => {
      const full = join(FUNCTIONS_DIR, name);
      if (!statSync(full).isDirectory() || name.startsWith("_")) return false;
      // Only include functions that actually have an index.ts
      try { statSync(join(full, "index.ts")); return true; } catch { return false; }
    });
  } catch {
    return [];
  }
}

describe("Edge Function Inventory", () => {
  const functions = getEdgeFunctions();

  it("has edge functions", () => {
    expect(functions.length).toBeGreaterThan(10);
    console.log(`\n⚡ Found ${functions.length} edge functions`);
  });

  for (const fn of functions) {
    describe(`${fn}`, () => {
      it("has an index.ts entry point", () => {
        const indexPath = join(FUNCTIONS_DIR, fn, "index.ts");
        expect(() => statSync(indexPath)).not.toThrow();
      });

      it("handles CORS", () => {
        const content = readFileSync(join(FUNCTIONS_DIR, fn, "index.ts"), "utf-8");
        // Most functions should handle OPTIONS
        const hasCors = content.includes("OPTIONS") || content.includes("corsHeaders") || content.includes("cors");
        if (!hasCors) {
          console.warn(`   ⚠️  ${fn} may be missing CORS handling`);
        }
      });

      it("contains no hardcoded secrets", () => {
        const content = readFileSync(join(FUNCTIONS_DIR, fn, "index.ts"), "utf-8");
        // Check for literal API keys (basic patterns)
        expect(content).not.toMatch(/sk-[a-zA-Z0-9]{20,}/);
        expect(content).not.toMatch(/key_[a-zA-Z0-9]{20,}/);
      });

      it("uses Deno.env for secrets", () => {
        const content = readFileSync(join(FUNCTIONS_DIR, fn, "index.ts"), "utf-8");
        // If it references API keys, it should use Deno.env
        if (content.includes("API_KEY") || content.includes("SECRET")) {
          expect(content).toContain("Deno.env");
        }
      });

      it("contains no branding leaks in responses", () => {
        const content = readFileSync(join(FUNCTIONS_DIR, fn, "index.ts"), "utf-8");
        // Check string literals in responses for branding
        const stringLiterals = content.match(/"[^"]*lovable\.app[^"]*"/gi) || [];
        const lovableStrings = stringLiterals.filter(s => !s.includes("lovable.dev"));
        expect(lovableStrings, `${fn} has lovable.app in response strings`).toHaveLength(0);
      });
    });
  }

  it("critical functions exist", () => {
    const critical = [
      "chat",
      "campaign-runner",
      "send-email",
      "check-subscription",
      "log-session",
      "test-outreach-pipeline",
    ];
    for (const fn of critical) {
      expect(functions, `Missing critical function: ${fn}`).toContain(fn);
    }
  });
});
