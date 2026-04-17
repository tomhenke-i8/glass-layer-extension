import { test, expect, type Page } from '@playwright/test';
import { readFileSync, writeFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

/* ─── Types ─── */
interface PathStep {
  action: 'assert' | 'click' | 'fill' | 'scroll';
  selector: string;
  fallbacks?: string[];
  expect?: string;
  value?: string;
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

interface HealEntry {
  pathId: string;
  stepIndex: number;
  oldSelector: string;
  newSelector: string;
  healedAt: string;
}

/* ─── Load vault ─── */
const VAULT_PATH = join(__dirname, 'glass-paths.json');
const REPORT_PATH = join(__dirname, 'golden-path-report.json');

const vault = JSON.parse(readFileSync(VAULT_PATH, 'utf-8'));
const paths: GoldenPath[] = vault.paths;

const BASE_URL = process.env.E2E_BASE_URL || process.env.E2E_PREVIEW_URL || 'https://glassai.lovable.app';
const AUTH_EMAIL = process.env.E2E_AUTH_EMAIL;
const AUTH_PASSWORD = process.env.E2E_AUTH_PASSWORD;

/* ─── Accumulators ─── */
const results: { id: string; passed: boolean; firstTry: boolean; healed: boolean }[] = [];
const healLog: HealEntry[] = [];
const highFragility: string[] = [];

/* ─── Helpers ─── */

/** Try a selector, if it fails try each fallback. Returns the working selector or null. */
async function resolveSelector(page: Page, primary: string, fallbacks: string[] = [], timeoutMs = 5000): Promise<string | null> {
  try {
    await page.locator(primary).first().waitFor({ state: 'attached', timeout: timeoutMs });
    return primary;
  } catch {
    for (const fb of fallbacks) {
      try {
        await page.locator(fb).first().waitFor({ state: 'attached', timeout: 2000 });
        return fb;
      } catch { /* next fallback */ }
    }
    return null;
  }
}

/** Execute a single step, with self-heal. Returns { ok, firstTry, healEntry? } */
async function executeStep(
  page: Page,
  step: PathStep,
  pathId: string,
  stepIndex: number
): Promise<{ ok: boolean; firstTry: boolean; healEntry?: HealEntry }> {
  const primary = step.selector;
  const fallbacks = step.fallbacks || [];

  const resolved = await resolveSelector(page, primary, fallbacks);

  if (!resolved) {
    return { ok: false, firstTry: false };
  }

  const firstTry = resolved === primary;
  let healEntry: HealEntry | undefined;

  if (!firstTry) {
    healEntry = {
      pathId,
      stepIndex,
      oldSelector: primary,
      newSelector: resolved,
      healedAt: new Date().toISOString(),
    };
  }

  const loc = page.locator(resolved).first();

  switch (step.action) {
    case 'assert': {
      if (step.expect === 'visible') {
        await expect(loc).toBeVisible({ timeout: 5000 });
      } else if (step.expect?.startsWith('value:')) {
        const expectedVal = step.expect.slice(6);
        await expect(loc).toHaveValue(expectedVal, { timeout: 5000 });
      } else if (step.expect?.startsWith('text:')) {
        const expectedText = step.expect.slice(5);
        await expect(loc).toContainText(expectedText, { timeout: 5000 });
      } else {
        await expect(loc).toBeAttached({ timeout: 5000 });
      }
      break;
    }
    case 'click':
      await loc.click({ timeout: 5000 });
      break;
    case 'fill':
      await loc.fill(step.value || '', { timeout: 5000 });
      break;
    case 'scroll':
      await loc.scrollIntoViewIfNeeded({ timeout: 5000 });
      break;
  }

  return { ok: true, firstTry, healEntry };
}

/** Authenticate if credentials are available */
async function authenticate(page: Page) {
  if (!AUTH_EMAIL || !AUTH_PASSWORD) return false;
  await page.goto(`${BASE_URL}/auth`, { waitUntil: 'domcontentloaded', timeout: 15000 });
  try {
    await page.locator("input[type='email']").fill(AUTH_EMAIL, { timeout: 5000 });
    await page.locator("input[type='password']").fill(AUTH_PASSWORD, { timeout: 5000 });
    await page.locator("button[type='submit']").click({ timeout: 5000 });
    await page.waitForURL('**/chat**', { timeout: 10000 }).catch(() => {});
    return true;
  } catch {
    return false;
  }
}

/* ─── Test Suite ─── */

// Split into public and auth-gated
const publicPaths = paths.filter(p => !p.auth);
const authPaths = paths.filter(p => p.auth);

test.describe('Golden Paths — Public', () => {
  for (const gp of publicPaths) {
    test(`${gp.id} — ${gp.name}`, async ({ page }) => {
      try {
        await page.goto(`${BASE_URL}${gp.route}`, {
          waitUntil: 'networkidle',
          timeout: 30000,
        });
        // Give React lazy routes a beat to mount after network settles
        await page.waitForLoadState('domcontentloaded').catch(() => {});

        let allFirstTry = true;
        for (let i = 0; i < gp.steps.length; i++) {
          const result = await executeStep(page, gp.steps[i], gp.id, i);
          if (!result.ok) {
            results.push({ id: gp.id, passed: false, firstTry: false, healed: false });
            if (gp.fragility === 'high') highFragility.push(gp.id);
            throw new Error(`${gp.id} step ${i} failed: selector "${gp.steps[i].selector}" not found (no fallbacks worked)`);
          }
          if (!result.firstTry) allFirstTry = false;
          if (result.healEntry) healLog.push(result.healEntry);
        }

        results.push({ id: gp.id, passed: true, firstTry: allFirstTry, healed: !allFirstTry });
      } catch (err) {
        // Make sure every failure is recorded, even goto/navigation timeouts
        if (!results.find(r => r.id === gp.id)) {
          results.push({ id: gp.id, passed: false, firstTry: false, healed: false });
          if (gp.fragility === 'high') highFragility.push(gp.id);
        }
        throw err;
      }
    });
  }
});

test.describe('Golden Paths — Auth-Gated', () => {
  test.beforeAll(async ({ browser }) => {
    if (!AUTH_EMAIL || !AUTH_PASSWORD) {
      test.skip();
      return;
    }
    const page = await browser.newPage();
    await authenticate(page);
    await page.close();
  });

  for (const gp of authPaths) {
    test(`${gp.id} — ${gp.name}`, async ({ page }) => {
      if (!AUTH_EMAIL) {
        test.skip();
        return;
      }
      try {
        await authenticate(page);
        await page.goto(`${BASE_URL}${gp.route}`, {
          waitUntil: 'networkidle',
          timeout: 30000,
        });
        await page.waitForLoadState('domcontentloaded').catch(() => {});

        let allFirstTry = true;
        for (let i = 0; i < gp.steps.length; i++) {
          const result = await executeStep(page, gp.steps[i], gp.id, i);
          if (!result.ok) {
            results.push({ id: gp.id, passed: false, firstTry: false, healed: false });
            if (gp.fragility === 'high') highFragility.push(gp.id);
            throw new Error(`${gp.id} step ${i} failed: selector "${gp.steps[i].selector}" not found`);
          }
          if (!result.firstTry) allFirstTry = false;
          if (result.healEntry) healLog.push(result.healEntry);
        }

        results.push({ id: gp.id, passed: true, firstTry: allFirstTry, healed: !allFirstTry });
      } catch (err) {
        if (!results.find(r => r.id === gp.id)) {
          results.push({ id: gp.id, passed: false, firstTry: false, healed: false });
          if (gp.fragility === 'high') highFragility.push(gp.id);
        }
        throw err;
      }
    });
  }
});

/* ─── Reporting & Vault Update (runs after all tests) ─── */
test.afterAll(async () => {
  const totalRan = results.length;
  const passed = results.filter(r => r.passed).length;
  const failed = results.filter(r => !r.passed).length;
  const firstTryPasses = results.filter(r => r.passed && r.firstTry).length;
  const score = totalRan > 0 ? ((firstTryPasses / totalRan) * 100).toFixed(1) : '0.0';

  // Apply healed selectors (when any step auto-healed during the run)
  if (healLog.length > 0) {
    for (const heal of healLog) {
      const path = vault.paths.find((p: GoldenPath) => p.id === heal.pathId);
      if (path && path.steps[heal.stepIndex]) {
        path.steps[heal.stepIndex].selector = heal.newSelector;
      }
    }
  }
  // Always record path outcomes — not only when healing occurred
  for (const r of results) {
    const path = vault.paths.find((p: GoldenPath) => p.id === r.id);
    if (path) {
      path.status = r.passed ? 'verified_demo_ready' : 'failed';
    }
  }
  try {
    writeFileSync(VAULT_PATH, JSON.stringify(vault, null, 2));
  } catch { /* CI may not allow writes */ }

  // Write report
  const report = {
    timestamp: new Date().toISOString(),
    summary: {
      totalPaths: totalRan,
      passed,
      failed,
      firstTryPasses,
      pathReliabilityScore: `${score}%`,
    },
    highFragilityAreas: [...new Set(highFragility)],
    healLog,
    failedPaths: results.filter(r => !r.passed).map(r => r.id),
  };

  try {
    writeFileSync(REPORT_PATH, JSON.stringify(report, null, 2));
    console.log(`\n📊 Path Reliability Score: ${score}%`);
    console.log(`   Passed: ${passed}/${totalRan} | First-try: ${firstTryPasses} | Healed: ${healLog.length}`);
    if (highFragility.length) console.log(`   ⚠️  High-fragility: ${highFragility.join(', ')}`);
  } catch { /* best effort */ }
});
