import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:3001',
    trace: 'retain-on-failure',
    ...devices['Desktop Chrome']
  },
  webServer: {
    // npm.cmd is Windows-specific; npm works on GitHub's Ubuntu runner and locally.
    command: 'npm run dev:frontend',
    url: 'http://localhost:3001',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000
  }
});
