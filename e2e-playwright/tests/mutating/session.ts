import { execFileSync } from 'node:child_process';
import { Browser, expect, test } from '@playwright/test';
import { API_URL, MUTATING_STATE } from '../../playwright.config';
import { SUPERADMIN } from '../data';
import { RUN_GUARD_ENV, RUN_ISOLATED } from './run-guard';

/** Answer of the backend test endpoint when Gmail and SMTP credentials are blank. */
const MAIL_BLOCKED = 'SMTP credenciales no configuradas';

/**
 * Throw unless the "mutating" project runs alone (see run-guard.ts). Readonly tests
 * running at the same time would see the reseed and lose their session.
 */
function assertIsolatedRun(): void {
  const run = process.env[RUN_GUARD_ENV];
  if (run === RUN_ISOLATED) {
    return;
  }
  throw new Error(
    run === undefined
      ? 'Run guard not active (a --reporter option replaces the configured reporters): ' +
          'add ./tests/mutating/run-guard.ts to it. Nothing was reseeded.'
      : `The mutating project must run alone, but this run also schedules other projects (${run}). ` +
          'Use --project=mutating (or npm run verify:mutating). Nothing was reseeded.',
  );
}

/**
 * Throw unless the backend runs with the e2e override (no Gmail or SMTP credentials):
 * the flows approve requests and create users, which try to send email. `/test-email`
 * answers MAIL_BLOCKED without sending anything when the credentials are blank.
 */
async function assertMailBlocked(): Promise<void> {
  let answer: string;
  try {
    const response = await fetch(`${API_URL}/test-email`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ to: 'nobody@example.invalid' }),
    });
    answer = await response.text();
  } catch (error) {
    throw new Error(`Backend not reachable at ${API_URL}: ${error}. Nothing was reseeded.`);
  }
  if (!answer.includes(MAIL_BLOCKED)) {
    throw new Error(
      `The backend may send email (/test-email answered ${answer.slice(0, 200)}): start it with ` +
        'docker-compose.e2e.yml. Nothing was reseeded.',
    );
  }
}

/**
 * Reset amblema_qa with the QA seed and log in again as the QA superadmin.
 *
 * The JWT carries the superadmin id. `seed_qa.py --reset` recreates the user with a new
 * id, so a token issued before the reseed is rejected on writes (403) even though reads
 * still work. Every mutating spec calls this in `beforeAll` so it starts from the seed
 * with a valid session; the project reads the session from `MUTATING_STATE`.
 *
 * Before reseeding it checks that the run is isolated (`assertIsolatedRun`) and that the
 * backend cannot send email (`assertMailBlocked`); either failure throws first.
 *
 * Must be called inside a test or hook: the base URL comes from the project config.
 *
 * :param browser: Browser used to open a clean context for the login.
 */
export async function reseedAndLogin(browser: Browser): Promise<void> {
  assertIsolatedRun();
  await assertMailBlocked();
  // The reseed alone takes ~23 s, too close to the default 30 s hook timeout once the
  // login is added: extend the calling hook by the reseed timeout below.
  test.info().setTimeout(test.info().timeout + 120_000);
  execFileSync(
    'docker',
    ['exec', '-w', '/home', 'amblema_development_back', 'python', 'scripts/seed_qa.py', '--reset'],
    // Throws on a non-zero exit code or on timeout.
    { timeout: 120_000, stdio: 'pipe' },
  );
  // The fixture browser applies the project options to new contexts: an explicit empty
  // state avoids reading MUTATING_STATE (missing on the first run, stale after a reseed).
  const context = await browser.newContext({
    baseURL: test.info().project.use.baseURL,
    storageState: { cookies: [], origins: [] },
  });
  try {
    const page = await context.newPage();
    await page.goto('/auth/login');
    await page.locator('#input-email').fill(SUPERADMIN.email);
    await page.locator('#input-password').fill(SUPERADMIN.password);
    await page.getByRole('button', { name: /iniciar sesión/i }).click();
    await expect(page).toHaveURL(/\/pages\/dashboard/);
    await context.storageState({ path: MUTATING_STATE });
  } finally {
    await context.close();
  }
}
