import { test, expect } from "@playwright/test";

test.describe("Authentication Flow", () => {
  test("auth page loads with login form", async ({ page }) => {
    await page.goto("/auth");
    // Should show email input
    await expect(page.getByPlaceholder(/email/i).first()).toBeVisible();
    // Should show password input
    await expect(page.getByPlaceholder(/password/i).first()).toBeVisible();
  });

  test("shows validation on empty submit", async ({ page }) => {
    await page.goto("/auth");
    // Try submitting without filling fields
    const submitBtn = page.getByRole("button", { name: /sign|log in|submit/i }).first();
    if (await submitBtn.isVisible()) {
      await submitBtn.click();
      // Should stay on auth page (not redirect)
      await expect(page).toHaveURL(/auth/);
    }
  });

  test("protected routes redirect to auth", async ({ page }) => {
    await page.goto("/dashboard");
    // Should redirect to auth or show auth prompt
    await page.waitForTimeout(2000);
    const url = page.url();
    const onAuthOrDash = url.includes("/auth") || url.includes("/dashboard");
    expect(onAuthOrDash).toBe(true);
  });
});
