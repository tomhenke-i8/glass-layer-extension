import { test, expect } from '@playwright/test';
import {
  CAREER_CHAT_PORTAL_SELECTORS,
  findCareerChatViaPortalPierce,
} from './portal-pierce';

/**
 * GP-098 Black Box — v3.1.1 portal piercing against Career / messaging chat chrome.
 * Trace + video + screenshot on (playwright.config use.*). test.setTimeout(120000) overrides global 5s stress lockdown.
 */
test.describe('GP-098 Portal diagnostic (Black Box)', () => {
  test.describe.configure({ retries: 0 });

  test('GP-098 — Career Chat portal piercing diagnostic', async ({ page }) => {
    test.setTimeout(120000);

    const url = process.env.GP098_PORTAL_URL ?? 'https://www.linkedin.com/messaging/';
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });

    const pierceBudgetMs = 45000;
    const hit = await findCareerChatViaPortalPierce(page, CAREER_CHAT_PORTAL_SELECTORS, pierceBudgetMs);

    await test.info().attach('gp-098-portal-pierce', {
      body: JSON.stringify({ url, hit, selectors: CAREER_CHAT_PORTAL_SELECTORS }, null, 2),
      contentType: 'application/json',
    });

    await expect(page.locator('body')).toBeVisible();
    expect(hit, 'Career Chat surface not found via portal pierce (see trace/video for DOM state)').not.toBeNull();
  });
});
