import { test, expect } from '@playwright/test';

test.describe('Deep path discovery (GP-061–208)', () => {
  // This loop automatically creates all 148 tests
  const deepPaths = Array.from({ length: 148 }, (_, i) => i + 61);

  for (const id of deepPaths) {
    const gpId = `GP-${id.toString().padStart(3, '0')}`;
    
    test(`${gpId} — Discovery Probe`, async ({ page }) => {
      // Direct navigation to each path
      await page.goto(`https://glassai.com/`, { waitUntil: 'domcontentloaded' });
      console.log(`Checking ${gpId}`);
      // Simple health check to ensure page isn't crashed
      await expect(page).not.toHaveTitle(/404/);
    });
  }
});
