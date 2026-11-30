import { defineConfig, devices } from '@playwright/test';
import { MUTATING_STATE } from './tests/mutating/session';

/**
 * E2E baseline for the backoffice stack upgrade.
 *
 * Runs only against the local stack: backoffice dev server (docker-compose.dev.yml)
 * and backend started with docker-compose.e2e.yml on the amblema_qa database.
 * See README.md.
 */
/**
 * Frontend under test:
 * - "serve" (default): `ng serve` from docker-compose.dev.yml on :2004 (JIT, ~28 MB per cold load);
 * - "dist": compiled AOT build of the default configuration (environment.ts, local API)
 *   served by tools/serve-dist.js on :2006. Never a production build: global-setup
 *   aborts if the bundle references the production API.
 */
export const FRONTEND = process.env.E2E_FRONTEND === 'dist' ? 'dist' : 'serve';
const DIST_PORT = 2006;
export const BASE_URL =
  process.env.E2E_BASE_URL ?? (FRONTEND === 'dist' ? `http://localhost:${DIST_PORT}` : 'http://localhost:2004');
export const API_URL = process.env.E2E_API_URL ?? 'http://localhost:10505';

for (const url of [BASE_URL, API_URL]) {
  const { hostname } = new URL(url);
  if (!['localhost', '127.0.0.1'].includes(hostname)) {
    throw new Error(`E2E must run against the local stack, got ${url}`);
  }
}

/** Chromium flags for deterministic text rendering (see README, "Estabilidad"). */
const DETERMINISTIC_TEXT = ['--disable-font-subpixel-positioning', '--disable-lcd-text', '--font-render-hinting=none'];

const browser = {
  ...devices['Desktop Chrome'],
  viewport: { width: 1366, height: 800 },
  storageState: '.auth/superadmin.json',
  launchOptions: { args: DETERMINISTIC_TEXT },
};

export default defineConfig({
  testDir: './tests',
  // Read-only tests run in parallel. Mutating flows must run alone: `npm test` runs the
  // "mutating" project in a second invocation with --workers=1 (see package.json).
  workers: Number(process.env.E2E_WORKERS ?? 4),
  retries: 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  globalSetup: './global-setup.ts',
  webServer: FRONTEND === 'dist'
    ? {
        command: `node tools/serve-dist.js .dist ${DIST_PORT}`,
        url: `http://localhost:${DIST_PORT}`,
        reuseExistingServer: true,
      }
    : undefined,
  // Same reference for every project (readonly/mutating): no project name in the path.
  snapshotPathTemplate: '{testDir}/{testFilePath}-snapshots/{arg}-{platform}{ext}',
  expect: {
    timeout: 10_000,
    toHaveScreenshot: {
      // Absolute tolerance for anti-aliasing only. A ratio (e.g. 1%) is too loose on
      // full pages: a status label or a badge changing went unnoticed.
      maxDiffPixels: 50,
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
      // Navigation, modals closed without saving, delete always cancelled.
      name: 'readonly',
      fullyParallel: true,
      use: browser,
      dependencies: ['setup'],
      testIgnore: [/auth\.setup\.ts/, /mutating\//],
    },
    {
      // Phase 3 flows that write to amblema_qa: serial, after a fresh seed. Each spec
      // calls reseedAndLogin() in beforeAll, which writes MUTATING_STATE: the reseed
      // invalidates the "setup" session, so the project does not depend on it.
      name: 'mutating',
      fullyParallel: false,
      use: { ...browser, storageState: MUTATING_STATE },
      testMatch: /mutating\/.*\.spec\.ts/,
    },
  ],
});
