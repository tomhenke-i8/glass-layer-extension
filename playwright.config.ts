import { defineConfig, devices } from '@playwright/test';

/**
 * v3.1.6 — Global test timeout 10s (aggressive fail); retries: 0; e2e-golden + mobile-chrome + sentinel.
 */
export default defineConfig({
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  /** Unknown / portal probes must fail fast — surface next bug quickly. */
  timeout: 10000,
  expect: {
    timeout: 5000,
  },
  workers: process.env.CI ? 1 : undefined,
  reporter: [['list']],
  use: {
    trace: 'on',
    screenshot: 'on',
    video: 'on',
  },
  projects: [
    {
      name: 'sentinel',
      testDir: './tests',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'e2e-golden',
      testDir: './e2e/golden-paths',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'mobile-chrome',
      testDir: './e2e/golden-paths',
      use: { ...devices['Pixel 5'] },
    },
  ],
});
