import { defineConfig, devices } from '@playwright/test';

/**
 * E2E baseline for the backoffice stack upgrade.
 *
 * Runs only against the local stack: backoffice dev server (docker-compose.dev.yml)
 * and backend started with docker-compose.e2e.yml on the amblema_qa database.
 * See README.md.
 */
export const BASE_URL = process.env.E2E_BASE_URL ?? 'http://localhost:2004';
export const API_URL = process.env.E2E_API_URL ?? 'http://localhost:10505';

for (const url of [BASE_URL, API_URL]) {
  const { hostname } = new URL(url);
  if (!['localhost', '127.0.0.1'].includes(hostname)) {
    throw new Error(`E2E must run against the local stack, got ${url}`);
  }
}

export default defineConfig({
  testDir: './tests',
  // The suites share one seeded database: keep them sequential.
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  globalSetup: './global-setup.ts',
  expect: {
    timeout: 10_000,
    toHaveScreenshot: {
      // Small tolerance for anti-aliasing; layout changes still fail.
      maxDiffPixelRatio: 0.01,
      animations: 'disabled',
    },
  },
  use: {
    baseURL: BASE_URL,
    viewport: { width: 1366, height: 800 },
    locale: 'es-VE',
    timezoneId: 'America/Caracas',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'setup', testMatch: /auth\.setup\.ts/ },
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1366, height: 800 }, storageState: '.auth/superadmin.json' },
      dependencies: ['setup'],
      testIgnore: /auth\.setup\.ts/,
    },
  ],
});
