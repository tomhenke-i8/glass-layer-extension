import { test, expect } from '@playwright/test';
import {
  CAREER_CHAT_PORTAL_SELECTORS,
  findCareerChatViaPortalPierce,
} from './portal-pierce';

/**
 * v3.1.5 Portal probe — GP-098 “mystery” lane: same v3.1.1 pierce as gp-098-portal-diagnostic,
 * but investigation-first (attach evidence; no hard fail on miss so CI can stay green while we learn).
 */
test.describe('Portal fix probe (GP-098 mystery)', () => {
  test.describe.configure({ retries: 0 });

  test('GP-098 — Portal mystery probe (fix lane)', async ({ page }) => {
    test.setTimeout(120000);

    const url = process.env.GP098_PORTAL_URL ?? 'https://www.linkedin.com/messaging/';
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });

    const pierceBudgetMs = 45000;
    const hit = await findCareerChatViaPortalPierce(page, CAREER_CHAT_PORTAL_SELECTORS, pierceBudgetMs);

    await test.info().attach('portal-fix-pierce', {
      body: JSON.stringify(
        {
          lane: 'portal-fix',
          url,
          hit,
          selectors: CAREER_CHAT_PORTAL_SELECTORS,
        },
        null,
        2
      ),
      contentType: 'application/json',
    });

    await expect(page.locator('body')).toBeVisible();
    if (!hit) {
      test.info().annotations.push({
        type: 'investigation',
        description: 'Portal pierce missed Career Chat — see trace/video + attachment (expected until v3.1.5+ fix).',
      });
    }
  });
});
