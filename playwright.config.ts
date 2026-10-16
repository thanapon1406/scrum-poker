import { defineConfig, devices } from '@playwright/test'

// Dedicated port so the suite never collides with a dev server on :3000
const PORT = 3111
const baseURL = `http://127.0.0.1:${PORT}`

export default defineConfig({
  testDir: './test/e2e',
  fullyParallel: true,
  timeout: 90_000,
  expect: { timeout: 15_000 },
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : [['list']],
  use: {
    baseURL,
    trace: 'retain-on-failure',
  },
  webServer: {
    command: `npx next dev -p ${PORT}`,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    env: {
      NEXT_TELEMETRY_DISABLED: '1',
      // The app refuses to boot without these; all traffic is intercepted by
      // the in-memory Supabase REST mock in test/e2e/fixtures, so real values
      // are never needed.
      NEXT_PUBLIC_SUPABASE_URL: 'http://127.0.0.1:54321',
      NEXT_PUBLIC_SUPABASE_ANON_KEY: 'e2e-anon-key',
    },
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
})
