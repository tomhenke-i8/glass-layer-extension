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
  "/demo",
  "/waitlist",
];

// Routes that require auth (may render empty/loading for unauthenticated users)
const AUTH_GATED_ROUTES = [
  "/plans",
  "/dashboard",
];

for (const route of PUBLIC_ROUTES) {
  test(`Route ${route} loads without crash`, async ({ page }) => {
    const response = await page.goto(route);
    expect(response?.status()).toBeLessThan(400);
    // Wait for React hydration
    await page.waitForTimeout(2000);
    // Should have rendered content
    const bodyText = await page.locator("body").innerText();
    expect(bodyText.length).toBeGreaterThan(0);
  });
}

for (const route of AUTH_GATED_ROUTES) {
  test(`Auth-gated route ${route} loads without crash`, async ({ page }) => {
    const response = await page.goto(route);
    // Should return 200 (the app handles auth redirect client-side)
    expect(response?.status()).toBeLessThan(400);
    await page.waitForTimeout(3000);
    // Either redirected to auth or shows some UI
    const url = page.url();
    const bodyExists = await page.locator("body").count();
    expect(bodyExists).toBeGreaterThan(0);
  });
}
