/**
 * Golden Path Stress-Test Suite
 *
 * Validates all 100 paths in the glass_paths vault against both
 * the live site and the preview sandbox.
 *
 * Self-heal: When a primary selector fails, cycles through fallback
 * selectors. If a fallback works, logs the fix for vault update.
 *
 * Reports: Path Reliability Score + High-Fragility flagging.
 */
import { test, expect, type Page } from "@playwright/test";
import * as fs from "fs";
import * as path from "path";
import { fileURLToPath } from "url";

// ── Load vault ──
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const vaultPath = path.join(__dirname, "glass-paths.json");
const vault = JSON.parse(fs.readFileSync(vaultPath, "utf-8"));

interface PathStep {
  action: "assert" | "click" | "fill" | "scroll";
  selector: string;
  expect?: string;
  value?: string;
  fallback?: string[];
}

interface GoldenPath {
  id: string;
  name: string;
  route: string;
  auth: boolean;
  steps: PathStep[];
  status: string;
  fragility: string;
}

const paths: GoldenPath[] = vault.paths;

// ── Targets ──
const LIVE_URL = "https://glassai.lovable.app";
const PREVIEW_URL = process.env.E2E_PREVIEW_URL || LIVE_URL;

const targets = [
  { label: "live", baseURL: LIVE_URL },
  { label: "preview", baseURL: PREVIEW_URL },
];

// ── Results collector ──
interface PathResult {
  id: string;
  name: string;
  target: string;
  passed: boolean;
  firstTry: boolean;
  healedSelector?: string;
  originalSelector?: string;
  error?: string;
  fragility: string;
}

const results: PathResult[] = [];
const healLog: Array<{
  id: string;
  step: number;
  originalSelector: string;
  healedSelector: string;
  target: string;
  timestamp: string;
}> = [];

// ── Self-heal: try primary selector, then fallbacks ──
async function resolveSelector(
  page: Page,
  step: PathStep,
  pathId: string,
  stepIndex: number,
  targetLabel: string
): Promise<{ selector: string; healed: boolean }> {
  const primary = step.selector;
  const selectors = [primary, ...(step.fallback || [])];

  for (let i = 0; i < selectors.length; i++) {
    const sel = selectors[i];
    try {
      // Quick check — 5s timeout per selector
      const locator = page.locator(sel).first();
      await locator.waitFor({ state: "attached", timeout: 5000 });
      const healed = i > 0;
      if (healed) {
        healLog.push({
          id: pathId,
          step: stepIndex,
          originalSelector: primary,
          healedSelector: sel,
          target: targetLabel,
          timestamp: new Date().toISOString(),
        });
      }
      return { selector: sel, healed };
    } catch {
      // Try next fallback
    }
  }

  // All selectors failed
  return { selector: primary, healed: false };
}

// ── Execute a single step ──
async function executeStep(
  page: Page,
  step: PathStep,
  pathId: string,
  stepIndex: number,
  targetLabel: string
): Promise<{ success: boolean; healed: boolean; healedSelector?: string; error?: string }> {
  try {
    const { selector, healed } = await resolveSelector(
      page, step, pathId, stepIndex, targetLabel
    );

    switch (step.action) {
      case "assert": {
        const locator = page.locator(selector).first();
        if (step.expect === "visible") {
          await expect(locator).toBeVisible({ timeout: 10000 });
        } else if (step.expect?.startsWith("value:")) {
          const expected = step.expect.replace("value:", "");
          await expect(locator).toHaveValue(expected, { timeout: 5000 });
        } else {
          await expect(locator).toBeAttached({ timeout: 10000 });
        }
        break;
      }
      case "click": {
        const locator = page.locator(selector).first();
        await locator.click({ timeout: 10000 });
        break;
      }
      case "fill": {
        const locator = page.locator(selector).first();
        await locator.fill(step.value || "", { timeout: 10000 });
        break;
      }
      case "scroll": {
        const locator = page.locator(selector).first();
        await locator.scrollIntoViewIfNeeded({ timeout: 10000 });
        break;
      }
    }

    return { success: true, healed, healedSelector: healed ? selector : undefined };
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : String(e);
    return { success: false, healed: false, error: msg.slice(0, 200) };
  }
}

// ── Generate tests ──
// Only test non-auth paths in automated runs (auth paths need credentials)
const publicPaths = paths.filter((p) => !p.auth);
const authPaths = paths.filter((p) => p.auth);

for (const target of targets) {
  test.describe(`[${target.label}] Public Golden Paths`, () => {
    for (const gp of publicPaths) {
      test(`${gp.id}: ${gp.name}`, async ({ page }) => {
        await page.goto(`${target.baseURL}${gp.route}`, {
          waitUntil: "domcontentloaded",
          timeout: 15000,
        });
        // Wait for React hydration
        await page.waitForTimeout(2000);

        let firstTry = true;
        for (let i = 0; i < gp.steps.length; i++) {
          const result = await executeStep(
            page, gp.steps[i], gp.id, i, target.label
          );
          if (result.healed) firstTry = false;
          if (!result.success) {
            results.push({
              id: gp.id,
              name: gp.name,
              target: target.label,
              passed: false,
              firstTry: false,
              error: result.error,
              fragility: gp.fragility,
            });
            expect.soft(result.success, `Step ${i} failed: ${result.error}`).toBe(true);
            return;
          }
        }

        results.push({
          id: gp.id,
          name: gp.name,
          target: target.label,
          passed: true,
          firstTry,
          fragility: gp.fragility,
        });
      });
    }
  });

  // Auth paths — only run if E2E_AUTH_EMAIL and E2E_AUTH_PASSWORD are set
  if (process.env.E2E_AUTH_EMAIL && process.env.E2E_AUTH_PASSWORD) {
    test.describe(`[${target.label}] Auth Golden Paths`, () => {
      test.beforeEach(async ({ page }) => {
        // Login flow
        await page.goto(`${target.baseURL}/auth`, { waitUntil: "domcontentloaded" });
        await page.waitForTimeout(1500);
        await page.fill("input[type='email']", process.env.E2E_AUTH_EMAIL!);
        await page.fill("input[type='password']", process.env.E2E_AUTH_PASSWORD!);
        await page.click("button[type='submit']");
        await page.waitForTimeout(3000);
      });

      for (const gp of authPaths) {
        test(`${gp.id}: ${gp.name}`, async ({ page }) => {
          await page.goto(`${target.baseURL}${gp.route}`, {
            waitUntil: "domcontentloaded",
            timeout: 15000,
          });
          await page.waitForTimeout(2000);

          let firstTry = true;
          for (let i = 0; i < gp.steps.length; i++) {
            const result = await executeStep(
              page, gp.steps[i], gp.id, i, target.label
            );
            if (result.healed) firstTry = false;
            if (!result.success) {
              results.push({
                id: gp.id,
                name: gp.name,
                target: target.label,
                passed: false,
                firstTry: false,
                error: result.error,
                fragility: gp.fragility,
              });
              expect.soft(result.success, `Step ${i} failed: ${result.error}`).toBe(true);
              return;
            }
          }

          results.push({
            id: gp.id,
            name: gp.name,
            target: target.label,
            passed: true,
            firstTry,
            fragility: gp.fragility,
          });
        });
      }
    });
  }
}

// ── Report generation ──
test.afterAll(async () => {
  const totalPaths = results.length;
  const passed = results.filter((r) => r.passed).length;
  const firstTryPasses = results.filter((r) => r.passed && r.firstTry).length;
  const reliabilityScore = totalPaths > 0
    ? ((firstTryPasses / totalPaths) * 100).toFixed(1)
    : "0.0";

  const highFragility = results.filter(
    (r) => !r.passed || r.fragility === "high"
  );

  const report = {
    timestamp: new Date().toISOString(),
    summary: {
      totalPaths,
      passed,
      failed: totalPaths - passed,
      firstTryPasses,
      pathReliabilityScore: `${reliabilityScore}%`,
    },
    highFragilityAreas: highFragility.map((r) => ({
      id: r.id,
      name: r.name,
      target: r.target,
      status: r.passed ? "passed_after_heal" : "FAILED",
      error: r.error,
    })),
    healLog,
    failedPaths: results
      .filter((r) => !r.passed)
      .map((r) => ({
        id: r.id,
        name: r.name,
        target: r.target,
        error: r.error,
      })),
  };

  // Write report to disk
  const reportPath = path.join(__dirname, "golden-path-report.json");
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));

  // Also write updated vault with healed selectors
  if (healLog.length > 0) {
    const updatedVault = JSON.parse(JSON.stringify(vault));
    for (const heal of healLog) {
      const pathEntry = updatedVault.paths.find(
        (p: GoldenPath) => p.id === heal.id
      );
      if (pathEntry) {
        pathEntry.steps[heal.step].selector = heal.healedSelector;
        pathEntry.status = "healed";
        pathEntry.last_healed_at = heal.timestamp;
        if (!pathEntry.heal_log) pathEntry.heal_log = [];
        pathEntry.heal_log.push(heal);
      }
    }
    fs.writeFileSync(vaultPath, JSON.stringify(updatedVault, null, 2));
  }

  // Mark verified paths
  const verifiedVault = JSON.parse(fs.readFileSync(vaultPath, "utf-8"));
  for (const r of results) {
    if (r.passed && r.firstTry) {
      const entry = verifiedVault.paths.find(
        (p: GoldenPath) => p.id === r.id
      );
      if (entry && entry.status === "pending") {
        entry.status = "verified_demo_ready";
      }
    }
  }
  fs.writeFileSync(vaultPath, JSON.stringify(verifiedVault, null, 2));

  // Console summary
  console.log("\n═══════════════════════════════════════════════");
  console.log("  GOLDEN PATH STRESS-TEST REPORT");
  console.log("═══════════════════════════════════════════════");
  console.log(`  Total Paths Tested:   ${totalPaths}`);
  console.log(`  Passed:               ${passed}`);
  console.log(`  Failed:               ${totalPaths - passed}`);
  console.log(`  First-Try Passes:     ${firstTryPasses}`);
  console.log(`  Path Reliability:     ${reliabilityScore}%`);
  console.log(`  Self-Heals Applied:   ${healLog.length}`);
  console.log("───────────────────────────────────────────────");

  if (highFragility.length > 0) {
    console.log("\n  ⚠️  HIGH-FRAGILITY AREAS (manual review):");
    for (const area of highFragility.slice(0, 10)) {
      console.log(`    ${area.id}: ${area.name} [${area.target}] — ${area.passed ? "healed" : "FAILED"}`);
    }
  }

  if (healLog.length > 0) {
    console.log("\n  🔧 SELF-HEAL LOG:");
    for (const h of healLog) {
      console.log(`    ${h.id} step ${h.step}: "${h.originalSelector}" → "${h.healedSelector}"`);
    }
  }

  console.log("\n  Full report: e2e/golden-paths/golden-path-report.json");
  console.log("═══════════════════════════════════════════════\n");
});
