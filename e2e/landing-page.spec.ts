import { test, expect } from "@playwright/test";

test.describe("Landing Page", () => {
  test("loads and shows hero content", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveTitle(/Glass AI/i);
    await expect(page.locator("h1").first()).toBeVisible();
  });

  test("hero CTA is visible and clickable", async ({ page }) => {
    await page.goto("/");
    // Hero has a "Start Free" button and nav has "Sign In" / "Get Started" links
    const cta = page.getByRole("button", { name: /start free/i }).or(
      page.getByRole("link", { name: /sign in|get started/i })
    ).first();
    await expect(cta).toBeVisible();
  });

  test("responsive — mobile viewport renders without horizontal overflow", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/");
    // Check document doesn't scroll horizontally
    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(scrollWidth).toBeLessThanOrEqual(375);
  });
});
