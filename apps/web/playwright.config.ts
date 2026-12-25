import { defineConfig, devices } from '@playwright/test';

const WEB = process.env.WEB_URL ?? 'http://localhost:5173';
const API = process.env.VITE_API_URL ?? 'http://localhost:3000/api';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  // Generous timeouts: the dev database may be a remote (e.g. Supabase) round trip away.
  expect: { timeout: 10_000 },
  use: { baseURL: WEB, trace: 'retain-on-failure', locale: 'vi-VN' },
  projects: [
    {
      name: 'e2e',
      testMatch: /(flow|browse|auth)\.spec\.ts/,
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'screenshots',
      testMatch: /screenshots\.spec\.ts/,
      use: { ...devices['Desktop Chrome'] },
      timeout: 300_000,
    },
  ],
  webServer: [
    {
      command: process.env.CI
        ? 'pnpm --filter @storyverse/api start'
        : 'pnpm --filter @storyverse/api dev',
      url: `${API}/health`,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
      cwd: '../..',
    },
    {
      command: 'pnpm exec vite --port 5173 --strictPort',
      url: WEB,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
  ],
});
