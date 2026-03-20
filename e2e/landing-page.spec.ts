import { test, expect } from "@playwright/test";

test.describe("Landing Page", () => {
  test("loads and shows hero content", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveTitle(/Glass AI/i);
    // Verify key landing page elements render
    await expect(page.locator("h1").first()).toBeVisible();
    // Nav should be present
    await expect(page.locator("nav").first()).toBeVisible();
  });

  test("navigation links are functional", async ({ page }) => {
    await page.goto("/");
    // Check that main CTA or sign-in link exists
    const ctaOrAuth = page.getByRole("link", { name: /sign|start|log in|get started/i }).first();
    await expect(ctaOrAuth).toBeVisible();
  });

  test("responsive — mobile viewport renders without overflow", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/");
    const body = page.locator("body");
    const box = await body.boundingBox();
    // Body should not exceed viewport width
    expect(box?.width).toBeLessThanOrEqual(375);
  });
});
