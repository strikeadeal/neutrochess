// E2E tests run against the production build served under /neutrochess/ (like GitHub Pages).
// Locally: chromium (with CPU throttling in the responsiveness spec). CI also runs Playwright WebKit.
import { defineConfig, devices } from '@playwright/test';

const projects = [
  { name: 'chromium', use: { ...devices['iPhone 13'], browserName: 'chromium', defaultBrowserType: 'chromium' } },
];
if (process.env.CI) projects.push({ name: 'webkit', use: { ...devices['iPhone 13'] } });

export default defineConfig({
  testDir: 'test/e2e',
  timeout: 120000,
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['github']] : 'list',
  use: { baseURL: 'http://localhost:4173/neutrochess/', trace: 'off', serviceWorkers: 'allow' },
  projects,
  webServer: { command: 'node tools/build.mjs && node tools/serve.mjs 4173', url: 'http://localhost:4173/neutrochess/', reuseExistingServer: !process.env.CI, timeout: 60000 },
});
