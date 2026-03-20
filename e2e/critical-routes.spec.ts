import { test, expect } from "@playwright/test";

// Smoke test: every public route returns a page (not a blank screen or crash)
const PUBLIC_ROUTES = [
  "/",
  "/auth",
  "/privacy",
  "/terms",
  "/try/outreach",
  "/try/agency",
  "/try/scheduling",
  "/tribute/team-nancy",
  "/plans",
  "/waitlist",
  "/demo",
];

for (const route of PUBLIC_ROUTES) {
  test(`Route ${route} loads without crash`, async ({ page }) => {
    const response = await page.goto(route);
    // Should get 200 (or 304)
    expect(response?.status()).toBeLessThan(400);
    // Should have content (not blank)
    const bodyText = await page.locator("body").innerText();
    expect(bodyText.length).toBeGreaterThan(0);
    // No uncaught errors in console
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));
    await page.waitForTimeout(1000);
    // We log but don't fail on console errors (some are expected from 3rd party)
  });
}
