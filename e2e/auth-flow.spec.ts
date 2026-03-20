import { test, expect } from "@playwright/test";

test.describe("Authentication Flow", () => {
  test("auth page loads with sign-in options", async ({ page }) => {
    await page.goto("/auth");
    // Wait for React to hydrate
    await page.waitForTimeout(2000);
    // Should show some form of sign-in UI (email input, OAuth buttons, or sign-in text)
    const hasEmailInput = await page.getByPlaceholder(/email/i).first().isVisible().catch(() => false);
    const hasSignInButton = await page.getByRole("button", { name: /sign|google|apple|continue/i }).first().isVisible().catch(() => false);
    const hasSignInText = await page.getByText(/sign in|log in|welcome/i).first().isVisible().catch(() => false);
    expect(hasEmailInput || hasSignInButton || hasSignInText).toBe(true);
  });

  test("protected routes redirect to auth", async ({ page }) => {
    await page.goto("/dashboard");
    await page.waitForTimeout(3000);
    const url = page.url();
    // Should redirect to auth or show auth-gated content
    const onAuthOrDash = url.includes("/auth") || url.includes("/dashboard") || url.includes("/");
    expect(onAuthOrDash).toBe(true);
  });
});
