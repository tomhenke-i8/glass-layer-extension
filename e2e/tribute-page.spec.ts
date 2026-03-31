import { test, expect } from "@playwright/test";

test.describe("Team Nancy Tribute Page", () => {
  test("loads tribute page with form", async ({ page }) => {
    await page.goto("/tribute/team-nancy");
    // Title should be visible
    await expect(page.getByText(/Her Fight Is Our Fight/i).first()).toBeVisible();
    // Form fields should be present
    await expect(page.getByPlaceholder(/Jane Doe/i).first()).toBeVisible();
    await expect(page.getByPlaceholder(/jane@example/i).first()).toBeVisible();
  });

  test("submit button is visible and labeled", async ({ page }) => {
    await page.goto("/tribute/team-nancy");
    const btn = page.getByRole("button", { name: /Count Me In/i });
    await expect(btn).toBeVisible();
  });

  test("form validates required fields", async ({ page }) => {
    await page.goto("/tribute/team-nancy");
    const btn = page.getByRole("button", { name: /Count Me In/i });
    await btn.click();
    // Should not navigate away — stays on page
    await expect(page).toHaveURL(/tribute\/team-nancy/);
  });

  test("Etsy shirt link is present", async ({ page }) => {
    await page.goto("/tribute/team-nancy");
    await expect(page.getByText(/Order a Team Nancy Shirt/i).first()).toBeVisible();
  });
});
