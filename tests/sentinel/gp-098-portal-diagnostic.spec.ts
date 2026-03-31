import { test, expect } from '@playwright/test';
import { CAREER_CHAT_PORTAL_SELECTORS } from './portal-pierce';

test.describe('GP-098 Portal diagnostic (Black Box)', () => {
  test.describe.configure({ retries: 0 });

  test('GP-098 — Career Chat portal piercing diagnostic', async ({ page }) => {
    test.setTimeout(120000);

    const url = process.env.GP098_PORTAL_URL ?? 'https://www.linkedin.com/messaging/';
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });

    const pierceBudgetMs = 45000;
    
    // We inject the "Super-Selector" directly into Playwright's testing engine
    const hit = await page.waitForFunction(({ selectors }) => {
        function deepQuerySelector(selector: string, root: Document | Element | ShadowRoot = document): Element | null {
            let el = root.querySelector(selector);
            if (el) return el;

            const elementsWithShadows = root.querySelectorAll('*');
            for (const element of elementsWithShadows) {
                if (element.shadowRoot) {
                    el = deepQuerySelector(selector, element.shadowRoot);
                    if (el) return el;
                }
            }
            return null;
        }

        // Loop through the known chat selectors and try to pierce to them
        for (const selector of selectors) {
            const target = deepQuerySelector(selector);
            if (target) {
                const rect = target.getBoundingClientRect();
                // Ensure it's not just in the DOM, but actually visible on screen
                if (rect.width > 0 && rect.height > 0) {
                    return true; 
                }
            }
        }
        return false; // If not found, Playwright automatically keeps polling
    }, { selectors: CAREER_CHAT_PORTAL_SELECTORS }, { timeout: pierceBudgetMs }).catch(() => false);

    await test.info().attach('gp-098-portal-pierce', {
      body: JSON.stringify({ url, hit, selectors: CAREER_CHAT_PORTAL_SELECTORS }, null, 2),
      contentType: 'application/json',
    });

    await expect(page.locator('body')).toBeVisible();
    
    // Check that our Super-Selector returned 'true' instead of checking for a null object
    expect(hit, 'Career Chat surface not found via portal pierce (see trace/video for DOM state)').toBeTruthy();
  });
});
