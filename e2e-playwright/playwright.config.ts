import { defineConfig, devices } from '@playwright/test';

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
/** Storage state of the "mutating" project, rewritten by `reseedAndLogin` (tests/mutating/session.ts). */
export const MUTATING_STATE = '.auth/mutating.json';

/** Set only by tools/smoke-prod.sh: registers the "smoke" project (see below). */
const SMOKE_PROD = process.env.SMOKE_PROD === '1';
export const SMOKE_PORT = Number(process.env.SMOKE_PORT ?? 2106);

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
  // "mutating" project in a second invocation (see package.json); the project is limited
  // to one worker and reseedAndLogin refuses a run shared with other projects (run guard).
  workers: Number(process.env.E2E_WORKERS ?? 4),
  retries: 0,
  // The run guard prints nothing; it must stay registered (see tests/mutating/run-guard.ts).
  reporter: [['list'], ['html', { open: 'never' }], ['./tests/mutating/run-guard.ts']],
  // The smoke project (SMOKE_PROD=1, tools/smoke-prod.sh) serves its own production build
  // and needs neither the dist server nor the backend seed.
  globalSetup: SMOKE_PROD ? undefined : './global-setup.ts',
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
      testIgnore: [/auth\.setup\.ts/, /mutating\//, /smoke\//],
    },
    {
      // Phase 3 flows that write to amblema_qa: serial, after a fresh seed. Each spec
      // calls reseedAndLogin() in beforeAll, which writes MUTATING_STATE: the reseed
      // invalidates the "setup" session, so the project does not depend on it. One worker
      // even if the run is started without --workers=1: the specs share amblema_qa.
      name: 'mutating',
      fullyParallel: false,
      workers: 1,
      use: { ...browser, storageState: MUTATING_STATE },
      testMatch: /mutating\/.*\.spec\.ts/,
    },
    // Production build behind the production nginx + service worker (tests/smoke/). Only
    // registered with SMOKE_PROD=1 (`npm run smoke:prod`), so it never joins `verify:dist`,
    // `verify:mutating:dist` or a bare `playwright test`.
    ...(SMOKE_PROD
      ? [
          {
            name: 'smoke',
            fullyParallel: false,
            workers: 1,
            testMatch: /smoke\/.*\.spec\.ts/,
            use: {
              ...devices['Desktop Chrome'],
              baseURL: `http://localhost:${SMOKE_PORT}`,
              // Chromium resolves amblema.org to nothing: also covers requests that the
              // service worker makes itself, which page.route cannot intercept.
              launchOptions: { args: ['--host-resolver-rules=MAP amblema.org ~NOTFOUND, MAP *.amblema.org ~NOTFOUND'] },
            },
          },
        ]
      : []),
  ],
});
